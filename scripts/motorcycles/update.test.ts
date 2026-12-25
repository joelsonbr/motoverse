import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors.ts";
import { mergeColorVariants, planData, type MotorcycleRow } from "../database/sync.ts";
import { planImages } from "../storage/upload-images.ts";
import type { Motorcycle } from "../../src/types/motorcycle";

const names = [
    "Lime Green",
    "Lime Green / Ebony / Pearl Blizzard White",
    "Metallic Yellowish Green / Ebony",
];

function motorcycle(): Motorcycle {
    return {
        slug: "kawasaki-ninja-500-se-2026", brand: "Kawasaki", model: "Ninja 500 SE", year: 2026,
        category: "Sport", price: null, description: "", featured: false,
        engine: { displacement: 451, cylinders: 2, valves: 8, power: null, torque: null, cooling: "", transmission: 6 },
        dimensions: { weight: null, seatHeight: null, fuelCapacity: null, length: null, width: null, height: null },
        brakes: { front: "", rear: "", abs: null }, suspension: { front: "", rear: "" },
        tires: { front: "", rear: "" }, technologies: [], colors: names, images: [],
        colorVariants: normalizeColors(names), sources: [],
        theme: { primary: "#16A34A", secondary: "#FFFFFF", background: "#09090B" },
    };
}

test("IDs iguais às pastas e nenhuma imagem inventada", () => {
    assert.deepEqual(normalizeColors(names).map(v => v.id), [
        "limeGreen", "limeGreen-ebony-pearlBlizzardWhite", "metallicYellowishGreen-ebony",
    ]);
    assert.deepEqual(normalizeColors([]), []);
    assert.deepEqual(normalizeColors(["Nova cor"])[0].hex, []);
});

test("preserva cores anteriores, URLs e detecta novas; não duplica", () => {
    const current = motorcycle();
    current.colorVariants![0].images = ["https://example.test/main.webp"];
    const result = mergeColorVariants(current, [names[0], names[1], "Nova cor"]);
    assert.equal(result.length, 4);
    assert.deepEqual(result[0].images, current.colorVariants![0].images);
    assert.deepEqual(result[3].images, []);
    assert.equal(result[2].id, "metallicYellowishGreen-ebony");
});

test("primeira coleta tem prioridade sobre nome legado; sem alterações na repetição", () => {
    const old = { ...motorcycle(), colors: ["Nome antigo"], colorVariants: [] };
    const first = mergeColorVariants(old, names);
    assert.equal(first.length, 3);
    const current = { ...motorcycle(), id: "test", updated_at: null } as MotorcycleRow;
    assert.deepEqual(planData(current, undefined, true), {});
});

test("upload incremental, placeholder, pasta desconhecida e arquivo alterado", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "motorcycles-test-"));
    try {
        const base = path.join(root, "kawasaki", "ninja-500-se-2026");
        await mkdir(path.join(base, "limeGreen"), { recursive: true });
        await mkdir(path.join(base, "naoCadastrada"), { recursive: true });
        // Conteúdo de teste com assinatura RIFF/WEBP; não é uma imagem de produção.
        const bytes = Buffer.from("RIFF1234WEBPtest", "ascii");
        const main = path.join(base, "limeGreen", "main.webp");
        await writeFile(main, bytes);
        await writeFile(path.join(base, "limeGreen", "engine.webp"), bytes);
        await writeFile(path.join(base, "naoCadastrada", "main.webp"), bytes);

        const url = (key: string) => "https://example.test/" + key;
        const initial = motorcycle();
        const first = await planImages(initial, initial, url, root);
        assert.equal(first.uploads.length, 2);
        assert.equal(first.variants[0].images.length, 6);
        assert.equal(first.variants[0].images[1], "");
        assert.ok(first.variants[0].images[5].endsWith("/engine.webp"));
        assert.deepEqual(first.variants[1].images, []);
        assert.ok(first.warnings.some(w => w.includes("naoCadastrada")));
        const updated = { ...initial, colorVariants: first.variants, images: first.images };
        const second = await planImages(updated, updated, url, root);
        assert.equal(second.uploads.length, 0);
        assert.deepEqual(second.images, first.images);

        await writeFile(main, Buffer.from("RIFF1234WEBPnew!", "ascii"));
        const third = await planImages(updated, updated, url, root);
        assert.equal(third.uploads.length, 1);
        assert.notEqual(third.images[0], first.images[0]);
        await rm(main);
        const fourth = await planImages(updated, updated, url, root);
        assert.equal(fourth.variants[0].images[0], first.variants[0].images[0]);
    } finally {
        await rm(root, { recursive: true, force: true });
    }
});

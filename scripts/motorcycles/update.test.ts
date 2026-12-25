import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors.ts";
import { mergeColorVariants, planData, type MotorcycleRow } from "../database/sync.ts";
import { planImages } from "../storage/upload-images.ts";
import type { Motorcycle } from "../../src/types/motorcycle.ts";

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


import { selectCollectionUrls } from "../scrapers/core/selectUrls.ts";
import { formatPlan } from "./report.ts";

const registeredUrls = [
    "https://www.kawasakibrasil.com/pt_br/motorcycles/ninja/ninja-500-se-2026.html",
    "https://www.kawasakibrasil.com/pt_br/motorcycles/ninja/ninja-zx-4r-se-2027.html",
    "https://www.kawasakibrasil.com/pt_br/motorcycles/ninja/ninja-650-2026.html",
    "https://www.yamaha-motor.com.br/product/r15-abs-774180",
    "https://www.yamaha-motor.com.br/product/r3-abs-connected-770613",
];

test("filtro Kawasaki seleciona somente uma URL, antes da coleta", () => {
    assert.deepEqual(selectCollectionUrls(registeredUrls, { model: "kawasaki-ninja-500-se-2026" }), [registeredUrls[0]]);
    assert.equal(selectCollectionUrls(registeredUrls).length, 5);
});

test("filtro Yamaha resolve produto e fonte cadastrada sem visitar outros modelos", () => {
    assert.deepEqual(selectCollectionUrls(registeredUrls, { model: "yamaha-r15-abs-2027" }), [registeredUrls[3]]);
    assert.deepEqual(selectCollectionUrls(registeredUrls, {
        model: "yamaha-r15-2027",
        sourceUrls: [registeredUrls[3] + "?origin=test"],
    }), [registeredUrls[3]]);
});

test("modelo sem URL correspondente interrompe, em vez de coletar todas", () => {
    assert.throws(() => selectCollectionUrls(registeredUrls, { model: "kawasaki-inexistente-2026" }));
});

test("relatório resume 3 variantes e 18 arquivos sem exibir URLs", () => {
    const current = { ...motorcycle(), colorVariants: [], colors: ["Antiga"], id: "test", updated_at: null };
    const variants = normalizeColors(names);
    const uploads = variants.flatMap(v => {
        const files = ["main.webp", "side.webp", "front.webp", "rear.webp", "dashboard.webp", "engine.webp"];
        v.images = files.map(name => "https://example.test/" + v.id + "/" + name);
        return files.map(name => ({
            name: v.name + "/" + name,
            storagePath: v.id + "/hash/" + name,
            buffer: Buffer.from("test"),
        }));
    });
    const report = formatPlan({
        slug: current.slug, previous: current,
        changes: { colorVariants: variants, colors: names, images: variants[0].images },
        uploads, warnings: [],
    }).join("\n");
    assert.match(report, /Cores: 0 → 3/);
    assert.equal((report.match(/6\/6 imagens/g) ?? []).length, 3);
    assert.match(report, /18 arquivo/);
    assert.doesNotMatch(report, /https:\/\//);
});

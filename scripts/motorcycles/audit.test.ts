import { test } from "node:test";
import assert from "node:assert/strict";

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { auditMotorcycle, main } from "./audit.ts";

import {
    createMotorcycle,
    type MotorcycleRow,
} from "../database/sync.ts";

import {
    normalizeKawasaki,
} from "../scrapers/normalizers/normalizeKawasaki.ts";

import {
    validateMotorcycle,
} from "../scrapers/validators/validateMotorcycle.ts";

import type {
    CollectedMotorcycle,
} from "../scrapers/index.ts";

import type {
    ScrapedMotorcycle,
} from "../scrapers/core/types.ts";

function fixture() {
    const raw: ScrapedMotorcycle = {
        brand: "Kawasaki",
        model: "Ninja 500 SE",
        year: 2026,

        price: 44490,
        currency: "BRL",
        includesFreight: false,

        image: null,
        colors: ["Lime Green"],
        technologies: [],
        features: [],

        specifications: {
            "Tipo de motor": "Bicilíndrico",
            "Potência máxima": "45 cv / 9.000 rpm",
            "Tipo do freio traseiro": "Discos duplos",
        },

        source:
            "https://www.kawasakibrasil.com/pt_br/motorcycles/ninja/ninja-500-se-2026.html",

        checkedAt: "2026-12-26T13:00:00Z",
    };

    const fresh: CollectedMotorcycle = {
        ...normalizeKawasaki(raw),
        validation: validateMotorcycle(raw),
    };

    const row: MotorcycleRow = {
        ...createMotorcycle(fresh),
        id: "test",
        updated_at: null,
    };

    row.price = 42690;
    row.engine.power = null;
    row.engine.cooling = "A confirmar";
    row.brakes.abs = false;
    row.brakes.rear = "Disco simples";

    return { row, fresh };
}

test("auditoria separa lacunas, propostas, conflitos e booleanos válidos", () => {
    const { row, fresh } = fixture();

    const original = structuredClone(row);

    const result = auditMotorcycle(row, fresh);

    const field = (path: string) =>
        result.fields.find(f => f.path === path)!;

    assert.equal(
        field("engine.power").status,
        "PREENCHER"
    );

    assert.equal(
        field("engine.power").proposed,
        45
    );

    assert.equal(
        field("engine.cooling").status,
        "PESQUISAR"
    );

    assert.equal(
        field("brakes.rear").status,
        "CONFLITO"
    );

    assert.equal(
        field("brakes.rear").proposed,
        null
    );

    assert.equal(
        field("brakes.abs").populated,
        true
    );

    assert.equal(
        field("brakes.abs").status,
        "SEM_CONFIRMACAO"
    );

    assert.equal(
        field("price").status,
        "REVISAR"
    );

    assert.deepEqual(row, original);
});

test("sem coleta válida não apresenta hipóteses como dados confirmados", () => {
    const { row, fresh } = fixture();

    for (const source of [
        undefined,
        { ...fresh, slug: "outro-modelo" },
    ]) {
        const result = auditMotorcycle(row, source);

        assert.equal(result.collected, false);
        assert.equal(result.fill, 0);
        assert.equal(result.review, 0);
        assert.equal(result.conflicts, 0);

        assert.ok(
            result.fields.every(f =>
                f.status === "PESQUISAR" ||
                f.status === "SEM_CONFIRMACAO"
            )
        );
    }
});

test("preço Yamaha não confirmado e tecnologias incompletas não são propostas", () => {
    const { row, fresh } = fixture();

    row.brand = "Yamaha";
    row.price = null;

    row.technologies = [{
        name: "ABS",
        description: "",
    }];

    const result = auditMotorcycle(row, {
        ...fresh,
        brand: "Yamaha",
        price: 24919,
    });

    assert.equal(
        result.fields.find(
            f => f.path === "price"
        )?.status,
        "PESQUISAR"
    );

    assert.equal(
        result.fields.find(
            f => f.path === "technologies"
        )?.status,
        "PESQUISAR"
    );
});

test("comando de auditoria usa apenas GET e gera relatórios sem publicar", async () => {
    const { row } = fixture();

    const dir = await mkdtemp(
        join(tmpdir(), "motoverse-audit-")
    );

    const cwd = process.cwd();

    const fetchOriginal = globalThis.fetch;

    const env = {
        SUPABASE_URL: process.env.SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    };

    try {
        process.chdir(dir);

        process.env.SUPABASE_URL = "https://example.invalid";

        process.env.SUPABASE_PUBLISHABLE_KEY = "anon-test";

        globalThis.fetch = async (input, init) => {
            const url = input instanceof Request
                ? input.url
                : String(input);

            const method = init?.method ??
                (input instanceof Request
                    ? input.method
                    : "GET");

            assert.equal(method, "GET");

            if (
                url.startsWith(
                    "https://example.invalid/rest/v1/motorcycles?"
                )
            ) {
                assert.ok(url.includes("slug=eq." + row.slug));

                return Response.json([row]);
            }

            if (url.endsWith("/ninja-500-se-2026.html")) {
                return new Response(`
                    <meta property="og:title"
                          content="Ninja 500 SE | 2026">

                    <script>
                        document.loader.modelYear=2026
                    </script>

                    <p>
                        <span class="stickybar__price">
                            R$ 44.490
                        </span>
                        + frete
                    </p>

                    <div class="prodspecs__row">
                        <span class="prodspecs__header">
                            Potência máxima
                        </span>
                        <span class="prodspecs__data">
                            45 cv / 9.000 rpm
                        </span>
                    </div>

                    <div class="prodspecs__row">
                        <span class="prodspecs__header">
                            Tipo do freio traseiro
                        </span>
                        <span class="prodspecs__data">
                            Discos duplos
                        </span>
                    </div>

                    <span class="productsummary__color-name">
                        Lime Green
                    </span>
                `);
            }

            throw new Error("URL inesperada");
        };

        await main(["--model", row.slug]);

        const report = JSON.parse(
            await readFile("reports/audit.json", "utf8")
        );

        assert.equal(report.failed, false);

        assert.equal(report.models.length, 1);

        assert.equal(report.models[0].conflicts, 1);

        assert.ok(report.models[0].fill > 0);

        assert.match(
            await readFile("reports/audit.html", "utf8"),
            /Auditoria técnica/
        );

        await assert.rejects(main(["--apply"]));
    } finally {
        globalThis.fetch = fetchOriginal;

        for (const [key, value] of Object.entries(env)) {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }

        process.chdir(cwd);

        await rm(dir, {
            recursive: true,
            force: true,
        });
    }
});
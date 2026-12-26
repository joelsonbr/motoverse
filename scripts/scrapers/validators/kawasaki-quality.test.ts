import { test } from "node:test";
import assert from "node:assert/strict";

import type {
    ScrapedMotorcycle,
    ScrapedFeature,
} from "../core/types.ts";

import {
    validateMotorcycle,
} from "./validateMotorcycle.ts";

import {
    normalizeKawasaki,
} from "../normalizers/normalizeKawasaki.ts";

import {
    createMotorcycle,
    planData,
    type MotorcycleRow,
} from "../../database/sync.ts";

const source =
    "https://www.kawasakibrasil.com/pt_br/motorcycles/ninja/ninja-500-se-2026.html";

const item = (
    name: string,
    description: string
): ScrapedFeature => ({
    name,
    description,
    image: null,
    details: null,
    source,
});

function raw(): ScrapedMotorcycle {
    return {
        brand: "Kawasaki",
        model: "Ninja 500 SE",
        year: 2026,

        price: 44490,
        currency: "BRL",
        includesFreight: false,

        image: "https://example.test/main.jpg",
        colors: ["Lime Green"],

        source,
        checkedAt: "2026-12-26T13:00:00Z",

        specifications: {
            "Tipo de motor": "Bicilíndrico",
            "Tipo do freio traseiro": "Discos duplos",
            "Diâmetro do freio traseiro": "220 mm",
        },

        technologies: [
            item("ABS", "Sistema antitravamento."),
            item("Luzes de Curva", "Descrição do KIPASS."),
        ],

        features: [
            item(
                "Cockpit de alta qualidade",
                "Painel LCD."
            ),
            item(
                "Recursos da Edição Especial",
                "Painel TFT e KIPASS."
            ),
            item(
                "Instrumentação TFT colorida de alta qualidade",
                "Painel TFT com smartphone."
            ),
            item(
                "Sistema de Partida de Ativação de Proximidade Inteligente da Kawasaki",
                "Sistema KIPASS."
            ),
        ],
    };
}

test("Ninja 500 SE diferencia LCD, TFT e KIPASS sem alterar a coleta original", () => {
    const input = raw();

    const original = structuredClone(input);

    const normalized = normalizeKawasaki(input);

    const validation = validateMotorcycle(input);

    assert.deepEqual(input, original);

    assert.equal(validation.corrections.length, 2);

    assert.equal(validation.warnings.length, 1);

    assert.equal(
        validation.warnings[0].field,
        "specifications.rearBrake"
    );

    assert.ok(
        !normalized.features.some(
            f => /LCD/.test(f.description)
        )
    );

    assert.equal(
        normalized.technologies.filter(
            t => t.name === "KIPASS"
        ).length,
        1
    );

    assert.ok(
        normalized.technologies.some(
            t => t.name === "Painel TFT com Conectividade"
        )
    );

    assert.ok(
        !normalized.technologies.some(
            t => t.name === "Luzes de Curva"
        )
    );
});

test("freio conflitante não substitui cadastro anterior nem vira dado inventado", () => {
    const normalized = normalizeKawasaki(raw());

    assert.equal(normalized.brakes.rear, null);

    assert.equal(normalized.brakes.rearDiameter, 220);

    const row: MotorcycleRow = {
        ...createMotorcycle(normalized),

        id: "test",
        updated_at: null,

        brakes: {
            ...createMotorcycle(normalized).brakes,
            rear: "Disco simples",
        },
    };

    assert.equal(
        planData(row, normalized, false).brakes,
        undefined
    );

    assert.equal(
        createMotorcycle(normalized).brakes.rear,
        ""
    );
});

test("sem confirmação independente, mantém avisos e não inventa tecnologia", () => {
    const input = raw();

    input.features = [
        item("Cockpit de alta qualidade", "Painel LCD."),
        item("Outro painel", "Painel TFT."),
    ];

    const normalized = normalizeKawasaki(input);

    const validation = validateMotorcycle(input);

    assert.equal(validation.corrections.length, 0);

    assert.ok(
        validation.warnings.some(
            w => w.field === "technologies.KIPASS"
        )
    );

    assert.ok(
        validation.warnings.some(
            w => w.field === "features.dashboard"
        )
    );

    assert.deepEqual(
        normalized.technologies.map(t => t.name),
        ["ABS"]
    );
});

test("regra do painel SE 2026 não é aplicada a outro ano ou versão", () => {
    for (const variant of [
        { year: 2027 },
        { model: "Ninja 500" },
    ]) {
        const input = {
            ...raw(),
            ...variant,
        };

        assert.ok(
            validateMotorcycle(input).warnings.some(
                w => w.field === "features.dashboard"
            )
        );

        assert.ok(
            !normalizeKawasaki(input).technologies.some(
                t => t.name === "Painel TFT com Conectividade"
            )
        );
    }
});
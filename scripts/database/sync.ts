import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import dotenv from "dotenv";

import type { NormalizedMotorcycle } from "../scrapers/normalizers/types";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas.");
}

const supabase = createClient(url, key);

const apply = process.argv.includes("--apply");

function isEmpty(value: unknown): boolean {
    return (
        value === null ||
        value === undefined ||
        value === "" ||
        (Array.isArray(value) && value.length === 0)
    );
}

function getTechnologies(motorcycle: NormalizedMotorcycle) {
    return motorcycle.technologies.map((technology) => ({
        name: technology.name,
        description: technology.description,
    }));
}

function getSources(motorcycle: NormalizedMotorcycle) {
    return [
        {
            name: motorcycle.brand,
            url: motorcycle.source,
            verifiedAt: motorcycle.checkedAt,
        },
    ];
}

async function insertMotorcycle(
    motorcycle: NormalizedMotorcycle
) {
    const data = {
        slug: motorcycle.slug,
        brand: motorcycle.brand,
        model: motorcycle.model,
        year: motorcycle.year,
        category: "Sport",
        price: motorcycle.price,
        description: "",
        featured: false,

        engine: motorcycle.engine,
        dimensions: motorcycle.dimensions,
        brakes: motorcycle.brakes,
        suspension: motorcycle.suspension,
        tires: motorcycle.tires,

        colors: motorcycle.colors,
        technologies: getTechnologies(motorcycle),
        images: [],
        sources: getSources(motorcycle),

        theme: {
            primary:
                motorcycle.brand === "Kawasaki"
                    ? "#16A34A"
                    : "#2563EB",

            secondary: "#18181B",
            background: "#09090B",
        },
    };

    if (apply) {
        const { error } = await supabase
            .from("motorcycles")
            .insert(data);

        if (error) throw error;
    }

    return apply
        ? "Cadastrada"
        : "Cadastro simulado";
}

async function syncMotorcycle(
    motorcycle: NormalizedMotorcycle
) {
    const { data: current, error } = await supabase
        .from("motorcycles")
        .select("id, price, technologies, colors, sources")
        .eq("slug", motorcycle.slug)
        .maybeSingle();

    if (error) throw error;

    if (!current) {
        return insertMotorcycle(motorcycle);
    }

    const changes: Record<string, unknown> = {};

    // Preço
    const price = motorcycle.price;

    if (
        Number.isFinite(price) &&
        price > 0 &&
        Number(current.price) !== price
    ) {
        changes.price = price;
    }

    // Tecnologias
    const technologies = getTechnologies(motorcycle);

    if (
        isEmpty(current.technologies) &&
        technologies.length > 0
    ) {
        changes.technologies = technologies;
    }

    // Cores
    if (
        isEmpty(current.colors) &&
        motorcycle.colors.length > 0
    ) {
        changes.colors = motorcycle.colors;
    }

    // Fontes
    if (
        isEmpty(current.sources) &&
        motorcycle.source
    ) {
        changes.sources = getSources(motorcycle);
    }

    const fields = Object.keys(changes);

    if (fields.length === 0) {
        return "Sem alterações";
    }

    console.log("Campos:", fields.join(", "));

    if (apply) {
        const { error } = await supabase
            .from("motorcycles")
            .update({
                ...changes,
                updated_at: new Date().toISOString(),
            })
            .eq("id", current.id);

        if (error) throw error;
    }

    return apply
        ? "Atualizada"
        : "Atualização simulada";
}

async function main() {
    const start = Date.now();

    const content = await readFile(
        "scripts/scrapers/output/motorcycles.json",
        "utf8"
    );

    const motorcycles: NormalizedMotorcycle[] =
        JSON.parse(content);

    const report = [];

    console.log("\nMOTOVERSE DATABASE SYNC\n");

    console.log(
        "Modo:",
        apply ? "ATUALIZAÇÃO REAL" : "SIMULAÇÃO"
    );

    for (const motorcycle of motorcycles) {
        console.log("\nProcessando:", motorcycle.model);

        try {
            const status = await syncMotorcycle(motorcycle);

            report.push({
                marca: motorcycle.brand,
                modelo: motorcycle.model,
                ano: motorcycle.year,
                preco: motorcycle.price,
                status,
            });

        } catch (error) {
            console.error("Falha:", motorcycle.slug, error);

            report.push({
                marca: motorcycle.brand,
                modelo: motorcycle.model,
                status: "Falhou",
            });

            process.exitCode = 1;
        }
    }

    console.log("\nRELATÓRIO FINAL\n");

    console.table(report);

    console.log(
        "Tempo:",
        ((Date.now() - start) / 1000).toFixed(2),
        "segundos"
    );
}

main().catch((error) => {
    console.error("Erro na sincronização:", error);
    process.exitCode = 1;
});
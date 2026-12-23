import { scrapeKawasaki } from "./brands/kawasaki";
import { scrapeYamaha } from "./brands/yamaha";

import { normalizeKawasaki } from "./normalizers/normalizeKawasaki";
import { normalizeYamaha } from "./normalizers/normalizeYamaha";

import { validateMotorcycle } from "./validators/validateMotorcycle";
import { createOutputDirectory, saveOutput } from "./core/saveOutput";

import type { NormalizedMotorcycle } from "./normalizers/types";

import kawasakiUrls from "./urls/kawasaki.json";
import yamahaUrls from "./urls/yamaha.json";

const urls = [...kawasakiUrls, ...yamahaUrls];

const manufacturers = {
    "kawasakibrasil.com": {
        scrape: scrapeKawasaki,
        normalize: normalizeKawasaki,
    },
    "yamaha-motor.com.br": {
        scrape: scrapeYamaha,
        normalize: normalizeYamaha,
    },
};

function getManufacturer(url: string) {
    const hostname = new URL(url).hostname.replace(/^www\./, "");

    const manufacturer =
        manufacturers[hostname as keyof typeof manufacturers];

    if (!manufacturer) {
        throw new Error(`Fabricante não suportada: ${hostname}`);
    }

    return manufacturer;
}

async function processMotorcycle(
    url: string
): Promise<NormalizedMotorcycle> {

    const manufacturer = getManufacturer(url);

    const raw = await manufacturer.scrape(url);

    const validation = validateMotorcycle(raw);

    const directory = await createOutputDirectory(raw);

    await saveOutput(directory, "raw.json", raw);
    await saveOutput(directory, "validation.json", validation);

    if (!validation.valid) {
        throw new Error(`Dados inválidos: ${raw.model}`);
    }

    const normalized = manufacturer.normalize(raw);

    await saveOutput(directory, "normalized.json", normalized);

    return normalized;
}

async function main() {
    const start = Date.now();

    const motorcycles: NormalizedMotorcycle[] = [];
    const report = [];

    console.log("\nMOTOVERSE DATA ENGINE\n");

    for (const url of urls) {
        try {
            const motorcycle = await processMotorcycle(url);

            motorcycles.push(motorcycle);

            report.push({
                marca: motorcycle.brand,
                modelo: motorcycle.model,
                ano: motorcycle.year,
                preco: motorcycle.price,
                status: "Sucesso",
            });

        } catch (error) {
            console.error("Falha:", url, error);

            report.push({
                url,
                status: "Falhou",
            });
        }
    }

    if (motorcycles.length > 0) {
        await saveOutput(
            "scripts/scrapers/output",
            "motorcycles.json",
            motorcycles
        );
    }

    console.log("\nRELATÓRIO FINAL\n");

    console.table(report);

    console.log("Motos coletadas:", motorcycles.length);
    console.log("Tempo:", (Date.now() - start) / 1000, "segundos");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
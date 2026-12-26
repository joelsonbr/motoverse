import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { scrapeKawasaki } from "./brands/kawasaki";
import { scrapeYamaha } from "./brands/yamaha";

import { normalizeKawasaki } from "./normalizers/normalizeKawasaki";
import { normalizeYamaha } from "./normalizers/normalizeYamaha";

import {
    validateMotorcycle,
    type ValidationResult,
} from "./validators/validateMotorcycle";

import {
    createOutputDirectory,
    saveOutput,
} from "./core/saveOutput";

import { selectCollectionUrls } from "./core/selectUrls.ts";

import type {
    NormalizedMotorcycle,
} from "./normalizers/types";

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

export type CollectedMotorcycle = NormalizedMotorcycle & {
    validation: ValidationResult;
};

interface CollectionOptions {
    brand?: string;
    model?: string;
    sourceUrls?: string[];
    verbose?: boolean;
}

function getManufacturer(url: string) {
    const hostname = new URL(url).hostname.replace(/^www\./, "");

    const manufacturer =
        manufacturers[hostname as keyof typeof manufacturers];

    if (!manufacturer) {
        throw new Error("Fabricante não suportada: " + hostname);
    }

    return manufacturer;
}

async function processMotorcycle(
    url: string,
    { model, verbose = true }: CollectionOptions,
): Promise<CollectedMotorcycle> {
    const manufacturer = getManufacturer(url);

    const raw = await manufacturer.scrape(url, verbose);

    const validation = validateMotorcycle(raw);

    const directory = await createOutputDirectory(raw);

    await saveOutput(directory, "raw.json", raw, verbose);

    await saveOutput(
        directory,
        "validation.json",
        validation,
        verbose
    );

    if (!validation.valid) {
        throw new Error("Dados inválidos: " + raw.model);
    }

    const normalized: CollectedMotorcycle = {
        ...manufacturer.normalize(raw),
        validation,
    };

    normalized.warnings = validation.warnings.map(
        w => w.message
    );

    if (model && normalized.slug !== model) {
        throw new Error(
            "A fonte retornou " +
            normalized.slug +
            ", mas o modelo solicitado foi " +
            model +
            "."
        );
    }

    await saveOutput(
        directory,
        "normalized.json",
        normalized,
        verbose
    );

    return normalized;
}

export async function collectMotorcycles(
    options: CollectionOptions = {},
): Promise<CollectedMotorcycle[]> {
    const start = Date.now();

    const verbose = options.verbose ?? true;

    const sources = options.brand
        ? {
            kawasaki: kawasakiUrls,
            yamaha: yamahaUrls,
        }[options.brand]
        : urls;

    if (!sources?.length) {
        throw new Error("Use --brand kawasaki ou --brand yamaha.");
    }

    const selectedUrls = selectCollectionUrls(sources, options);

    const motorcycles: CollectedMotorcycle[] = [];

    console.log(
        "\nCOLETA OFICIAL — " +
        selectedUrls.length +
        (selectedUrls.length === 1 ? " página" : " páginas")
    );

    for (const url of selectedUrls) {
        try {
            const motorcycle = await processMotorcycle(
                url,
                options
            );

            motorcycles.push(motorcycle);

            console.log(
                "  OK | " +
                motorcycle.brand + " " +
                motorcycle.model + " " +
                motorcycle.year + " | " +
                motorcycle.colors.length +
                (motorcycle.colors.length === 1 ? " cor" : " cores")
            );
        } catch (error) {
            if (verbose) {
                console.error("  FALHA |", url, error);
            } else {
                console.error(
                    "  FALHA |",
                    url,
                    "|",
                    error instanceof Error
                        ? error.message
                        : String(error)
                );
            }
        }
    }

    if (motorcycles.length !== selectedUrls.length) {
        console.warn("Coleta incompleta. Confira as falhas acima.");

        process.exitCode = 1;

        if (!options.model) return motorcycles;

        throw new Error("Falha na coleta do modelo solicitado.");
    }

    await mkdir("scripts/scrapers/output", {
        recursive: true,
    });

    const outputName =
        options.model || options.brand
            ? "motorcycles-filtered.json"
            : "motorcycles.json";

    await saveOutput(
        "scripts/scrapers/output",
        outputName,
        motorcycles,
        verbose
    );

    console.log(
        "Coletadas: " +
        motorcycles.length + "/" +
        selectedUrls.length + " | " +
        ((Date.now() - start) / 1000).toFixed(2) +
        "s"
    );

    return motorcycles;
}

if (
    process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href
) {
    collectMotorcycles()
        .then(motorcycles => {
            if (!motorcycles.length) process.exitCode = 1;
        })
        .catch(error => {
            console.error(error);
            process.exitCode = 1;
        });
}
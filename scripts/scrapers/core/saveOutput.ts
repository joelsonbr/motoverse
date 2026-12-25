
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { createSlug } from "../normalizers/parsers";

const OUTPUT_DIR = "scripts/scrapers/output";

interface MotorcycleIdentity {
    brand: string;
    model: string;
    year: number;
}

export async function createOutputDirectory(
    motorcycle: MotorcycleIdentity
): Promise<string> {

    const brand = createSlug(motorcycle.brand);

    const model = createSlug(
        `${motorcycle.model} ${motorcycle.year}`
    );

    if (!brand || !model) {
        throw new Error("Identificação da motocicleta inválida.");
    }

    const directory = join(
        OUTPUT_DIR,
        brand,
        model
    );

    await mkdir(directory, {
        recursive: true,
    });

    return directory;
}

export async function saveOutput(
    directory: string,
    filename: string,
    data: unknown,
    verbose = true
): Promise<void> {

    const filepath = join(directory, filename);

    await writeFile(
        filepath,
        JSON.stringify(data, null, 4),
        "utf8"
    );

    if (verbose) console.log("Arquivo salvo:", filepath);
}


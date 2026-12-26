import { parseArgs } from "node:util";
import { readdir } from "node:fs/promises";
import path from "node:path";

import { collectMotorcycles } from "../scrapers/index";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors";
import { createSlug } from "../scrapers/normalizers/parsers";
import { imageOrder } from "../storage/upload-images";

async function getFiles(folder: string): Promise<string[]> {
    try {
        const entries = await readdir(folder, {
            withFileTypes: true,
        });

        return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return [];
        }

        throw error;
    }
}

async function main() {
    const {
        values: { model, brand },
    } = parseArgs({ options: { model: { type: "string" }, brand: { type: "string" } } });
    if (model === "" || brand === "") throw new Error("Informe o modelo ou a marca.");
    console.log("\nMOTOVERSE | CORES POR MODELO");
    const motorcycles = await collectMotorcycles({ model, brand: brand?.toLowerCase(), verbose: false });

    let totalColors = 0;
    let totalMissing = 0;

    for (const motorcycle of motorcycles) {
        const variants = normalizeColors(motorcycle.colors);

        const brand = createSlug(motorcycle.brand);

        const modelFolder = motorcycle.slug.replace(`${brand}-`, "");

        console.log(`\n${motorcycle.brand} ${motorcycle.model} ${motorcycle.year}`);

        console.log("─".repeat(60));
        console.log(`Cores oficiais: ${variants.length}`);

        if (!variants.length) console.warn("  Nenhuma cor identificada. Confira a página da marca.");
        for (const variant of variants) {
            const folder = path.join("src", "assets", "motorcycles", brand, modelFolder, variant.id);

            const files = await getFiles(folder);

            const missing = imageOrder.filter((image) => !files.includes(image));

            const available = imageOrder.length - missing.length;

            totalColors++;
            totalMissing += missing.length;

            console.log(`\n  ${variant.name} — ${available}/6 imagens`);

            console.log("  Pasta:", folder);

            if (missing.length === 0) {
                console.log("  Galeria completa!");
            } else {
                console.log(`  Imagens faltantes: ${missing.join(", ")}`);
            }
        }
    }

    console.log("\nRESUMO");
    console.log("─".repeat(60));
    console.log(`Motocicletas: ${motorcycles.length}`);
    console.log(`Cores oficiais: ${totalColors}`);
    console.log(`Imagens para produzir: ${totalMissing}`);

    if (!motorcycles.length) {
        process.exitCode = 1;
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

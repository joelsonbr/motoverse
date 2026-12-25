import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Motorcycle, ColorVariant } from "../../src/types/motorcycle";

export const imageOrder = [
    "main.webp", "side.webp", "front.webp",
    "rear.webp", "dashboard.webp", "engine.webp",
];

export interface PlannedUpload {
    storagePath: string;
    buffer: Buffer;
    name: string;
}

export interface ImagePlan {
    variants: ColorVariant[];
    images: string[];
    uploads: PlannedUpload[];
    warnings: string[];
}

async function directoryEntries(folder: string) {
    try {
        return await readdir(folder, { withFileTypes: true });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw error;
    }
}

function safeSegment(value: string): boolean {
    return /^[a-z0-9][a-z0-9_-]*$/i.test(value);
}

function motorcycleFolder(motorcycle: Motorcycle): string {
    const brand = motorcycle.brand.toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = motorcycle.slug;
    if (!slug.startsWith(brand + "-") || !safeSegment(brand) || !safeSegment(slug)) {
        throw new Error("Slug inválido para a estrutura de pastas: " + slug);
    }
    return brand + "/" + slug.slice(brand.length + 1);
}

// Recupera o ângulo pelo nome do arquivo, inclusive de URLs antigas.
function toSlots(images: string[]): string[] {
    const slots = Array<string>(imageOrder.length).fill("");
    const unknown: Array<[number, string]> = [];
    images.forEach((url, index) => {
        if (!url) return;
        let name = "";
        try {
            name = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "");
        } catch {
            name = url.split("/").pop()?.split("?")[0] ?? "";
        }
        const slot = imageOrder.indexOf(name);
        if (slot >= 0) slots[slot] = url;
        else unknown.push([index, url]);
    });
    for (const [index, url] of unknown) {
        if (index < slots.length && !slots[index]) slots[index] = url;
    }
    return slots;
}

function isWebP(buffer: Buffer): boolean {
    return buffer.length >= 16 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP";
}

// Nenhuma escrita acontece neste planejamento. O conteúdo já lido é o que será enviado.
export async function planImages(
    motorcycle: Motorcycle,
    previous: Motorcycle | null,
    publicUrl: (storagePath: string) => string,
    assetsRoot = path.join(process.cwd(), "src", "assets", "motorcycles"),
): Promise<ImagePlan> {
    const folder = motorcycleFolder(motorcycle);
    const localRoot = path.join(assetsRoot, ...folder.split("/"));
    const rootEntries = await directoryEntries(localRoot);
    const uploads: PlannedUpload[] = [];
    const warnings: string[] = [];
    const variants = motorcycle.colorVariants ?? [];

    async function scan(local: string, remote: string, previousImages: string[], label: string) {
        const entries = await directoryEntries(local);
        const names = new Set(entries.filter(e => e.isFile()).map(e => e.name));
        const slots = toSlots(previousImages);
        for (const [index, filename] of imageOrder.entries()) {
            if (!names.has(filename)) {
                if (!slots[index]) warnings.push(label + ": falta " + filename);
                continue;
            }
            const buffer = await readFile(path.join(local, filename));
            if (!isWebP(buffer)) {
                throw new Error("Arquivo não é WebP válido: " + path.join(local, filename));
            }
            // Chave versionada por conteúdo: uma atualização não substitui
            // o objeto antigo antes de o banco aprovar a nova URL.
            const hash = createHash("sha256").update(buffer).digest("hex");
            const storagePath = remote + "/" + hash + "/" + filename;
            const url = publicUrl(storagePath);
            if (slots[index] !== url) {
                uploads.push({ storagePath, buffer, name: label + "/" + filename });
                slots[index] = url;
            }
        }
        return slots.some(Boolean) ? slots : [];
    }

    // Se não existem variantes, mantém o formato de galeria legado.
    if (!variants.length) {
        if (!rootEntries.some(e => e.isFile() && imageOrder.includes(e.name))) {
            return { variants: [], images: motorcycle.images ?? [], uploads, warnings };
        }
        const slots = await scan(localRoot, folder, motorcycle.images ?? [], motorcycle.slug);
        const images = slots[0] ? slots.filter(Boolean) : (motorcycle.images ?? []);
        if (!slots[0]) {
            uploads.length = 0;
            warnings.push("Galeria antiga sem main.webp: nenhuma imagem nova publicada.");
        }
        return { variants: [], images, uploads, warnings };
    }

    const registered = new Set(variants.map(v => v.id.toLowerCase()));
    for (const entry of rootEntries.filter(e => e.isDirectory())) {
        if (!registered.has(entry.name.toLowerCase())) {
            warnings.push("Pasta sem variante cadastrada (não publicada): " + folder + "/" + entry.name);
        }
    }

    // Só associar uma galeria antiga à cor quando a cor anterior é inequívoca.
    const oldColors = previous?.colors ?? [];
    const single = variants.length === 1 ? variants[0] : undefined;
    const compatibleLegacy = single && previous && oldColors.length === 1 &&
        oldColors[0].trim().toLowerCase() === single.name.trim().toLowerCase();

    const result: ColorVariant[] = [];
    for (const variant of variants) {
        if (!safeSegment(variant.id)) throw new Error("ID de cor inválido: " + variant.id);

        const matches = rootEntries.filter(e => e.isDirectory() &&
            e.name.toLowerCase() === variant.id.toLowerCase());
        if (matches.length > 1) throw new Error("Pastas de cor ambíguas: " + variant.id);

        const explicit = matches[0]?.name;
        const legacy = Boolean(compatibleLegacy && !explicit);
        const local = explicit ? path.join(localRoot, explicit) : legacy ? localRoot : path.join(localRoot, variant.id);

        const oldImages = variant.images?.some(Boolean) ? variant.images :
            legacy ? (previous?.images ?? []) : [];
        const images = await scan(local, folder + "/" + variant.id, oldImages, variant.name);
        result.push({ ...variant, images });
    }

    // Mantém a capa do catálogo compatível com os componentes que usam images[0].
    const cover = result.find(v => Boolean(v.images[0]));
    const images = cover ? cover.images.filter(Boolean) : (motorcycle.images ?? []);
    return { variants: result, images, uploads, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    console.error("Use npm run motorcycles:images para revisar as imagens.");
    process.exitCode = 1;
}

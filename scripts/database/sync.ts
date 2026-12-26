import { pathToFileURL } from "node:url";
import type { Motorcycle, ColorVariant, Source, Technology } from "../../src/types/motorcycle";
import type { NormalizedMotorcycle } from "../scrapers/normalizers/types";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors.ts";

export type MotorcycleRow = Motorcycle & {
    id: string;
    updated_at: string | null;
};

export type DataChanges = Record<string, unknown>;

function ordered(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(ordered);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([key, item]) => [key, ordered(item)]),
        );
    }
    return value;
}

export function same(a: unknown, b: unknown): boolean {
    return JSON.stringify(ordered(a)) === JSON.stringify(ordered(b));
}

function meaningful(value: unknown): boolean {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        (typeof value !== "number" || Number.isFinite(value))
    );
}

function mergeSpecs(current: unknown, incoming: object) {
    return {
        ...(current && typeof current === "object" ? current : {}),
        ...Object.fromEntries(Object.entries(incoming).filter(([, value]) => meaningful(value))),
    };
}

function mergeTechnologies(previous: Technology[], incoming: Technology[]) {
    const result = [...previous];
    for (const item of incoming) {
        if (!item.name.trim() || !item.description.trim()) continue;
        const index = result.findIndex(
            (t) => t.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
        );
        if (index === -1) result.push(item);
        else result[index] = { ...result[index], ...item };
    }
    return result;
}

// A coleta não apaga variantes que já foram publicadas.
// No primeiro cadastro, usamos a lista oficial atual, se disponível.
export function mergeColorVariants(
    current: Motorcycle | null,
    officialColors: string[],
): ColorVariant[] {
    const existing = Array.isArray(current?.colorVariants) ? current.colorVariants : [];
    const initialColors = officialColors.length > 0 ? officialColors : (current?.colors ?? []);
    const discovered = normalizeColors(initialColors);
    const result = [...existing];

    for (const item of discovered) {
        const index = result.findIndex(
            (v) =>
                v.id.toLowerCase() === item.id.toLowerCase() ||
                normalizeColors([v.name])[0]?.id.toLowerCase() === item.id.toLowerCase(),
        );
        if (index === -1) {
            result.push(item);
        } else {
            const old = result[index];
            result[index] = {
                ...old,
                name: item.name,
                hex: old.hex?.length ? old.hex : item.hex,
                images: old.images ?? [],
            };
        }
    }
    return result;
}

function mergeSources(
    previous: Source[],
    fresh: NormalizedMotorcycle,
    previousPrice?: number | null,
): Source[] {
    const result = [...previous];
    const index = result.findIndex((source) => source.url === fresh.source);
    if (index === -1) {
        result.push({
            name: fresh.brand,
            url: fresh.source,
            verifiedAt: fresh.checkedAt,
            ...(fresh.image ? { officialImage: fresh.image } : {}),
        });
    } else if (fresh.image && result[index].officialImage !== fresh.image) {
        result[index] = {
            ...result[index],
            officialImage: fresh.image,
            verifiedAt: fresh.checkedAt,
        };
    }
    const newPrice = confirmedPrice(fresh);
    if (newPrice !== null && fresh.priceSource) {
        const index = result.findIndex((source) => source.url === fresh.priceSource);
        const source = {
            name: fresh.brand + " — preço sugerido sem frete",
            url: fresh.priceSource,
            verifiedAt: fresh.checkedAt,
        };
        if (index === -1) result.push(source);
        else if (newPrice !== previousPrice) result[index] = source;
    }
    return result;
}

function confirmedPrice(fresh: NormalizedMotorcycle): number | null {
    if (fresh.price === null || !Number.isFinite(fresh.price) || fresh.price <= 0) return null;
    if (fresh.brand === "Yamaha" && (fresh.includesFreight !== false || !fresh.priceSource)) return null;
    return fresh.price;
}

export function createMotorcycle(fresh: NormalizedMotorcycle): Motorcycle {
    // A estrutura essencial continua igual à usada pelo sync anterior.
    return {
        slug: fresh.slug,
        brand: fresh.brand,
        model: fresh.model,
        year: fresh.year,
        category: "Sport",
        price: confirmedPrice(fresh),
        description: "",
        featured: false,
        engine: { ...fresh.engine, cooling: fresh.engine.cooling ?? "" },
        dimensions: fresh.dimensions,
        brakes: {
            ...fresh.brakes,
            front: fresh.brakes.front ?? "",
            rear: fresh.brakes.rear ?? "",
            abs: fresh.brakes.abs,
        },
        suspension: {
            ...fresh.suspension,
            front: fresh.suspension.front ?? "",
            rear: fresh.suspension.rear ?? "",
        },
        tires: { front: fresh.tires.front ?? "", rear: fresh.tires.rear ?? "" },
        technologies: fresh.technologies.map(({ name, description }) => ({ name, description })),
        colors: fresh.colors,
        images: [],
        colorVariants: normalizeColors(fresh.colors),
        sources: mergeSources([], fresh),
        theme: {
            primary: fresh.brand === "Kawasaki" ? "#16A34A" : "#2563EB",
            secondary: "#18181B",
            background: "#09090B",
        },
    };
}

export function planData(
    current: MotorcycleRow,
    fresh: NormalizedMotorcycle | undefined,
    colorsOnly: boolean,
): DataChanges {
    const proposed: DataChanges = {};
    const variants = mergeColorVariants(current, fresh?.colors ?? []);
    proposed.colorVariants = variants;
    if (variants.length) proposed.colors = variants.map((v) => v.name);

    if (fresh && !colorsOnly) {
        // Preservar campos ausentes na coleta; não excluir dados automaticamente.
        const price = confirmedPrice(fresh);
        if (price !== null) proposed.price = price;
        proposed.engine = mergeSpecs(current.engine, fresh.engine);
        proposed.dimensions = mergeSpecs(current.dimensions, fresh.dimensions);
        proposed.brakes = mergeSpecs(current.brakes, fresh.brakes);
        proposed.suspension = mergeSpecs(current.suspension, fresh.suspension);
        proposed.tires = mergeSpecs(current.tires, fresh.tires);
        proposed.technologies = mergeTechnologies(
            current.technologies ?? [],
            fresh.technologies.map(({ name, description }) => ({ name, description })),
        );
        proposed.sources = mergeSources(current.sources ?? [], fresh, current.price);
    }

    return Object.fromEntries(
        Object.entries(proposed).filter(
            ([key, value]) => !same(current[key as keyof MotorcycleRow], value),
        ),
    );
}

// Entrada antiga: o comando central substitui a execução direta.

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    console.error("Use npm run motorcycles:update para revisar as alterações.");
    process.exitCode = 1;
}

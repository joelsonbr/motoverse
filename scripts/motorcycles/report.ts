import type { Source, Technology } from "../../src/types/motorcycle.ts";
import type { MotorcycleRow } from "../database/sync.ts";
import type { PlannedUpload } from "../storage/upload-images.ts";
import { same } from "../database/sync.ts";

export interface ChangePlan {
    slug: string;
    previous: MotorcycleRow | null;
    changes: Record<string, unknown>;
    uploads: PlannedUpload[];
    warnings: string[];
}

interface Detail {
    label: string;
    before: string;
    after: string;
    summary?: string;
    url?: string;
}

interface Section {
    title: string;
    rows: Detail[];
}

const labels: Record<string, string> = {
    price: "Preço de referência",
    engine: "Motor",
    dimensions: "Dimensões",
    brakes: "Freios",
    suspension: "Suspensão",
    tires: "Pneus",
    technologies: "Tecnologias",
    sources: "Fontes",
    description: "Descrição",
    brand: "Fabricante",
    model: "Modelo",
    year: "Ano",
    slug: "Identificador",
    category: "Categoria",
    featured: "Destaque",
    theme: "Tema",
    type: "Tipo",
    displacement: "Cilindrada",
    cylinders: "Cilindros",
    valves: "Válvulas",
    valveSystem: "Sistema de válvulas",
    power: "Potência",
    powerRpm: "Rotação da potência",
    torque: "Torque",
    torqueRpm: "Rotação do torque",
    compressionRatio: "Taxa de compressão",
    bore: "Diâmetro do cilindro",
    stroke: "Curso do pistão",
    cooling: "Refrigeração",
    fuelSystem: "Alimentação",
    lubrication: "Lubrificação",
    starter: "Partida",
    ignition: "Ignição",
    transmission: "Marchas",
    clutch: "Embreagem",
    finalDrive: "Transmissão final",
    weight: "Peso em ordem de marcha",
    dryWeight: "Peso a seco",
    seatHeight: "Altura do assento",
    fuelCapacity: "Tanque",
    length: "Comprimento",
    width: "Largura",
    height: "Altura",
    wheelbase: "Entre-eixos",
    groundClearance: "Altura do solo",
    front: "Dianteiro",
    rear: "Traseiro",
    frontDiameter: "Diâmetro dianteiro",
    rearDiameter: "Diâmetro traseiro",
    frontCaliper: "Pinça dianteira",
    rearCaliper: "Pinça traseira",
    frontTravel: "Curso dianteiro",
    rearTravel: "Curso traseiro",
    abs: "ABS",
    primary: "Cor principal",
    secondary: "Cor secundária",
    background: "Fundo",
};

const units: Record<string, string> = {
    displacement: "cc",
    power: "cv",
    powerRpm: "rpm",
    torque: "kgf·m",
    torqueRpm: "rpm",
    weight: "kg",
    dryWeight: "kg",
    fuelCapacity: "L",
    seatHeight: "mm",
    length: "mm",
    width: "mm",
    height: "mm",
    wheelbase: "mm",
    groundClearance: "mm",
    bore: "mm",
    stroke: "mm",
    frontDiameter: "mm",
    rearDiameter: "mm",
    frontTravel: "mm",
    rearTravel: "mm",
};

const label = (key: string) => labels[key] ?? key;

const count = (value: unknown) =>
    Array.isArray(value) ? value.filter(Boolean).length : 0;

const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};

function valueText(value: unknown, key = ""): string {
    if (value == null || value === "") return "Não informado";

    if (typeof value === "boolean") {
        return value ? "Sim" : "Não";
    }

    if (typeof value === "number") {
        if (key === "price") {
            return value.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
            });
        }

        return value.toLocaleString("pt-BR") +
            (units[key] ? " " + units[key] : "");
    }

    if (Array.isArray(value)) {
        return value.map(item => valueText(item)).join(", ") || "Nenhum";
    }

    if (typeof value === "object") {
        return Object.entries(record(value))
            .map(([k, v]) => label(k) + ": " + valueText(v, k))
            .join("; ");
    }

    return String(value).replace(/\s+/g, " ");
}

function warningsText(warnings: string[]) {
    const missing = new Map<string, Set<string>>();
    const other = new Set<string>();

    for (const warning of warnings) {
        const match = warning.match(/^(.+): falta (.+)$/);

        if (!match) {
            other.add(warning);
            continue;
        }

        const files = missing.get(match[1]) ?? new Set<string>();

        files.add(match[2]);
        missing.set(match[1], files);
    }

    return [
        ...other,
        ...Array.from(missing, ([color, files]) =>
            color + ": " + files.size + "/6 imagens faltando" +
            (
                files.size === 6
                    ? " (galeria incompleta)"
                    : " (" + [...files].join(", ") + ")"
            )
        ),
    ];
}

export function describePlan(plan: ChangePlan) {
    const previous = plan.previous;

    const current = {
        ...previous,
        ...plan.changes,
    } as MotorcycleRow;

    const changed = Object.keys(plan.changes).length > 0;

    const oldColors = previous?.colorVariants ?? [];
    const colors = current.colorVariants ?? [];

    const variants = colors.map(variant => {
        const old = oldColors.find(v => v.id === variant.id);

        const uploads = plan.uploads.filter(
            u => u.name.slice(0, u.name.lastIndexOf("/")) === variant.name
        ).length;

        return {
            name: variant.name,
            id: variant.id,
            status: !old ? "NOVA" : same(old, variant) ? "OK" : "ALTERADA",
            photos: count(variant.images),
            uploads,
        };
    });

    const sections: Section[] = [];

    for (const [field, after] of Object.entries(plan.changes)) {
        const before = previous?.[field as keyof MotorcycleRow];

        if (["colorVariants", "images", "colors", "slug"].includes(field)) {
            continue;
        }

        const rows: Detail[] = [];

        if (field === "technologies") {
            const a = (before ?? []) as Technology[];
            const b = (after ?? []) as Technology[];

            for (const t of b) {
                const old = a.find(o => o.name === t.name);

                if (!same(old, t)) {
                    rows.push({
                        label: t.name,
                        before: old?.description ?? "Ausente",
                        after: t.description,
                        summary: old
                            ? "Descrição atualizada"
                            : "Nova tecnologia",
                    });
                }
            }

            for (const t of a.filter(o => !b.some(n => n.name === o.name))) {
                rows.push({
                    label: t.name,
                    before: t.description,
                    after: "Removida",
                    summary: "Tecnologia removida",
                });
            }
        } else if (field === "sources") {
            const a = (before ?? []) as Source[];
            const b = (after ?? []) as Source[];

            for (const s of b) {
                const old = a.find(o => o.url === s.url);

                if (!same(old, s)) {
                    rows.push({
                        label: s.name,
                        before: old ? "Fonte cadastrada" : "Ausente",
                        after: s.verifiedAt || "Fonte cadastrada",
                        url: s.url,
                        summary: old ? "Fonte atualizada" : "Nova fonte",
                    });
                }
            }

            for (const s of a.filter(o => !b.some(n => n.url === o.url))) {
                rows.push({
                    label: s.name,
                    before: "Fonte cadastrada",
                    after: "Removida",
                    url: s.url,
                    summary: "Fonte removida",
                });
            }
        } else if (
            after &&
            typeof after === "object" &&
            !Array.isArray(after)
        ) {
            const a = record(before);
            const b = record(after);

            for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
                if (!same(a[key], b[key]) && (previous || b[key] != null)) {
                    rows.push({
                        label: label(key),
                        before: valueText(a[key], key),
                        after: valueText(b[key], key),
                    });
                }
            }
        } else {
            rows.push({
                label: field === "price" ? "Preço" : label(field),
                before: valueText(before, field),
                after: valueText(after, field),
            });
        }

        if (rows.length) {
            sections.push({
                title: label(field),
                rows,
            });
        }
    }

    return {
        title: [current.brand, current.model, current.year]
            .filter(Boolean)
            .join(" ") || plan.slug,

        changed,
        isNew: !previous,
        variants,
        sections,

        oldColorCount: oldColors.length,

        colorsChanged:
            "colorVariants" in plan.changes ||
            "colors" in plan.changes,

        removedColors: oldColors
            .filter(v => !colors.some(n => n.id === v.id))
            .map(v => v.name),

        legacyColors: current.colors ?? [],

        galleryChanged: "images" in plan.changes,
        oldGalleryCount: count(previous?.images),
        galleryCount: count(current.images),

        uploads: plan.uploads.length,
        warnings: warningsText(plan.warnings),

        uploadKb: Math.round(
            plan.uploads.reduce((sum, u) => sum + u.buffer.length, 0) / 1024
        ),
    };
}

function short(value: string) {
    return value.length > 140
        ? value.slice(0, 137) + "..."
        : value;
}

export function formatPlan(plan: ChangePlan): string[] {
    const r = describePlan(plan);

    const lines = [
        "",
        r.title.toUpperCase(),
        "─".repeat(52),
        "  " + (
            r.isNew
                ? "NOVO MODELO"
                : r.changed
                    ? "REVISAR ALTERAÇÕES"
                    : "SEM ALTERAÇÕES"
        ),
    ];

    if (r.variants.length || r.colorsChanged) {
        lines.push(
            "  Cores: " +
            (r.colorsChanged ? r.oldColorCount + " → " : "") +
            r.variants.length
        );

        for (const v of r.variants) {
            lines.push(
                "    [" + v.status + "] " + v.name +
                " — " + v.photos + "/6 imagens" +
                (v.uploads ? " | " + v.uploads + " para enviar" : "")
            );
        }

        if (r.removedColors.length) {
            lines.push("    Removidas: " + r.removedColors.join(" | "));
        }

        if (!r.variants.length && r.legacyColors.length) {
            lines.push("    " + r.legacyColors.join(" | "));
        }
    }

    if (r.galleryChanged) {
        lines.push(
            "  Galeria do catálogo: " +
            r.oldGalleryCount + " → " +
            r.galleryCount + " imagens (URLs atualizadas)"
        );
    }

    for (const section of r.sections) {
        lines.push("  " + section.title);

        for (const row of section.rows) {
            lines.push(
                "    " + row.label + ": " +
                (
                    row.summary ??
                    (short(row.before) + " → " + short(row.after))
                )
            );
        }
    }

    lines.push(
        "  Upload: " + r.uploads + " arquivo(s)" +
        (r.uploads ? " | " + r.uploadKb + " KB" : "")
    );

    for (const warning of r.warnings) {
        lines.push("  AVISO: " + warning);
    }

    return lines;
}

export function printPlan(plan: ChangePlan, verbose = false) {
    console.log(formatPlan(plan).join("\n"));

    if (verbose && Object.keys(plan.changes).length) {
        console.log("  Detalhes completos:");

        for (const [field, after] of Object.entries(plan.changes)) {
            console.dir({
                campo: field,
                antes: plan.previous?.[field as keyof MotorcycleRow],
                depois: after,
            }, { depth: null });
        }

        for (const upload of plan.uploads) {
            console.log("  Arquivo:", upload.name);
        }
    }
}
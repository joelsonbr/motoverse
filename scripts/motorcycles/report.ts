import type { ColorVariant } from "../../src/types/motorcycle.ts";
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

const names: Record<string, string> = {
    price: "Preço de referência",
    engine: "Motor",
    dimensions: "Dimensões",
    brakes: "Freios",
    suspension: "Suspensão",
    tires: "Pneus",
    technologies: "Tecnologias",
    sources: "Fontes",
    images: "Galeria do catálogo",
    colors: "Cores",
    colorVariants: "Variantes de cores",
    description: "Descrição",
};

function countImages(value: unknown): number {
    return Array.isArray(value) ? value.filter(Boolean).length : 0;
}

function pretty(value: unknown): string {
    if (value === null || value === undefined || value === "") return "não informado";
    if (typeof value === "boolean") return value ? "sim" : "não";
    if (typeof value === "string") return value.replace(/\s+/g, " ");
    return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function price(value: unknown): string {
    return typeof value === "number" && Number.isFinite(value)
        ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value)
        : pretty(value);
}

function groupWarnings(warnings: string[]): string[] {
    const missing = new Map<string, string[]>();
    const other: string[] = [];
    for (const warning of warnings) {
        const match = warning.match(/^(.+): falta (.+)$/);
        if (!match) {
            other.push(warning);
            continue;
        }
        const files = missing.get(match[1]) ?? [];
        files.push(match[2]);
        missing.set(match[1], files);
    }
    return [
        ...other,
        ...Array.from(
            missing,
            ([color, files]) =>
                color + ": " + files.length + " imagem(ns) ausente(s) (" + files.join(", ") + ")",
        ),
    ];
}

function uploadCount(variant: ColorVariant, uploads: PlannedUpload[]): number {
    return uploads.filter(
        (upload) => upload.name.slice(0, upload.name.lastIndexOf("/")) === variant.name,
    ).length;
}

function fieldChanges(before: unknown, after: unknown): string[] {
    if (
        before &&
        after &&
        typeof before === "object" &&
        typeof after === "object" &&
        !Array.isArray(before) &&
        !Array.isArray(after)
    ) {
        const a = before as Record<string, unknown>;
        const b = after as Record<string, unknown>;
        const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
        return [...keys]
            .filter((key) => !same(a[key], b[key]))
            .map((key) => "    " + key + ": " + pretty(a[key]) + " → " + pretty(b[key]));
    }
    return ["    " + pretty(before) + " → " + pretty(after)];
}

export function formatPlan(plan: ChangePlan): string[] {
    const title = plan.previous
        ? plan.previous.brand + " " + plan.previous.model + " " + plan.previous.year
        : String(plan.changes.brand) +
          " " +
          String(plan.changes.model) +
          " " +
          String(plan.changes.year);
    const lines = ["", title.toUpperCase(), "─".repeat(48)];

    if (!plan.previous) lines.push("  Novo modelo • cadastro pendente");
    const changed = Object.keys(plan.changes);
    if (!changed.length) lines.push("  Sem alterações.");
    else lines.push("  Campos alterados: " + changed.map((field) => names[field] ?? field).join(", "));

    if ("colorVariants" in plan.changes) {
        const before = plan.previous?.colorVariants ?? [];
        const after = plan.changes.colorVariants as ColorVariant[];
        const known = new Map(before.map((variant) => [variant.id, variant]));
        lines.push("  Cores: " + before.length + " → " + after.length);
        for (const variant of after) {
            const old = known.get(variant.id);
            const status = !old ? "NOVA" : same(old, variant) ? "OK" : "ALTERADA";
            const uploads = uploadCount(variant, plan.uploads);
            lines.push(
                "    [" +
                    status +
                    "] " +
                    variant.name +
                    " — " +
                    countImages(variant.images) +
                    "/6 imagens" +
                    (uploads ? " | " + uploads + " para enviar" : ""),
            );
        }
    }

    if ("colors" in plan.changes) {
        const old = plan.previous?.colors ?? [];
        lines.push("  Nomes anteriores: " + (old.join(" | ") || "nenhum"));
        if (!("colorVariants" in plan.changes)) {
            lines.push("  Novos nomes: " + (plan.changes.colors as string[]).join(" | "));
        }
    }

    if ("images" in plan.changes) {
        lines.push(
            "  Galeria do catálogo: " +
                countImages(plan.previous?.images) +
                " → " +
                countImages(plan.changes.images) +
                " imagens (URLs atualizadas)",
        );
    }

    for (const [field, after] of Object.entries(plan.changes)) {
        if (["colorVariants", "colors", "images"].includes(field)) continue;
        const before = plan.previous?.[field as keyof MotorcycleRow];
        if (field === "price") {
            lines.push("  Preço: " + price(before) + " → " + price(after));
        } else {
            lines.push("  " + (names[field] ?? field) + ":");
            lines.push(...fieldChanges(before, after));
        }
    }

    if (plan.uploads.length) {
        const bytes = plan.uploads.reduce((sum, upload) => sum + upload.buffer.length, 0);
        lines.push(
            "  Upload pendente: " +
                plan.uploads.length +
                " arquivo(s) • " +
                (bytes / 1024).toFixed(0) +
                " KB",
        );
    }
    for (const warning of groupWarnings(plan.warnings)) lines.push("  AVISO: " + warning);
    return lines;
}

export function printPlan(plan: ChangePlan, verbose = false) {
    console.log(formatPlan(plan).join("\n"));
    if (verbose && Object.keys(plan.changes).length) {
        console.log("  Detalhes completos:");
        for (const [field, after] of Object.entries(plan.changes)) {
            console.dir(
                { campo: field, antes: plan.previous?.[field as keyof MotorcycleRow], depois: after },
                { depth: null },
            );
        }
        for (const upload of plan.uploads) console.log("  Arquivo:", upload.name);
    }
}

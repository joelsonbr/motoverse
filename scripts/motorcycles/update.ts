import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { catalogClient } from "../database/client.ts";
import { saveReview } from "./review.ts";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type { Motorcycle } from "../../src/types/motorcycle.ts";
import { collectMotorcycles } from "../scrapers/index.ts";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors.ts";
import { createMotorcycle, planData, same, type MotorcycleRow } from "../database/sync.ts";
import { planImages } from "../storage/upload-images.ts";
import { printPlan, type ChangePlan } from "./report.ts";

const { values: flags } = parseArgs({
    options: {
        model: { type: "string" },
        apply: { type: "boolean" },
        verbose: { type: "boolean" },
        "images-only": { type: "boolean" },
        "colors-only": { type: "boolean" },
    },
});
const { apply = false, verbose = false, model } = flags;
if (model !== undefined && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(model)) throw new Error("Slug inválido.");
const imagesOnly = flags["images-only"] ?? false;
const colorsOnly = flags["colors-only"] || imagesOnly;
const supabase = catalogClient(apply);
const bucket = supabase.storage.from("motorcycles");

async function loadCatalog(): Promise<MotorcycleRow[]> {
    if (model) {
        const { data, error } = await supabase
            .from("motorcycles")
            .select("*")
            .eq("slug", model)
            .maybeSingle();
        if (error) throw error;
        return data ? [data as MotorcycleRow] : [];
    }

    const rows: MotorcycleRow[] = [];
    const pageSize = 100;
    for (let page = 0; ; page++) {
        const { data, error } = await supabase
            .from("motorcycles")
            .select("*")
            .order("slug")
            .range(page * pageSize, (page + 1) * pageSize - 1);
        if (error) throw error;
        rows.push(...(data as MotorcycleRow[]));
        if (data.length < pageSize) return rows;
    }
}

async function publish(plan: ChangePlan) {
    // Confere o registro antes de enviar imagens, evitando aplicar um plano antigo.
    const { data: current, error: readError } = await supabase
        .from("motorcycles")
        .select("*")
        .eq("slug", plan.slug)
        .maybeSingle();
    if (readError) throw readError;
    if (!same(current, plan.previous)) {
        throw new Error("O registro mudou durante a revisão. Execute a atualização novamente.");
    }

    // Objetos versionados pelo conteúdo permitem retry sem substituir imagens antigas.
    for (const upload of plan.uploads) {
        const { error } = await bucket.upload(upload.storagePath, upload.buffer, {
            contentType: "image/webp",
            cacheControl: "31536000",
            upsert: true,
        });
        if (error) throw error;
    }

    const values = { ...plan.changes, updated_at: new Date().toISOString() };
    if (!plan.previous) {
        const { error } = await supabase.from("motorcycles").insert(values);
        if (error) throw error;
    } else {
        let query = supabase.from("motorcycles").update(values).eq("id", plan.previous.id);
        query =
            plan.previous.updated_at === null
                ? query.is("updated_at", null)
                : query.eq("updated_at", plan.previous.updated_at);
        const { data, error } = await query.select("slug").maybeSingle();
        if (error) throw error;
        if (!data)
            throw new Error("Registro alterado durante o upload; banco não modificado por este plano.");
    }
}

export async function main() {
    console.log("\nMOTOVERSE UPDATE ENGINE");
    console.log("Modo:", apply ? "Revisão e aprovação" : "Simulação (sem alterar Supabase)");
    console.log("Escopo:", model ?? "Todos os modelos");
    console.log(
        "Atualizar:",
        imagesOnly ? "Imagens" : colorsOnly ? "Cores e imagens" : "Dados e imagens",
    );
    if (apply && (!stdin.isTTY || !stdout.isTTY)) {
        throw new Error("--apply exige um terminal interativo para a aprovação.");
    }

    // Resolve o filtro ANTES de consultar os fabricantes.
    const currentRows = await loadCatalog();
    if (model && imagesOnly && !currentRows.length) throw new Error("Modelo ausente no banco: " + model);
    const sourceUrls = model
        ? currentRows.flatMap((row) => (row.sources ?? []).map((source) => source.url))
        : [];

    const collected = imagesOnly ? [] : await collectMotorcycles({ model, sourceUrls, verbose });
    if (process.exitCode && apply)
        throw new Error(
            "Coleta incompleta. Operação cancelada antes de publicar. Use --model para revisar uma moto.",
        );
    if (!imagesOnly && !collected.length) {
        throw new Error("Nenhuma coleta válida. Nenhuma atualização será aplicada.");
    }

    const freshBySlug = new Map(
        collected.filter((m) => !model || m.slug === model).map((m) => [m.slug, m]),
    );
    const currentBySlug = new Map(currentRows.map((row) => [row.slug, row]));
    const slugs = imagesOnly ? currentBySlug.keys() : freshBySlug.keys();
    const plans: ChangePlan[] = [];
    const reviewed: ChangePlan[] = [];
    let failed = Boolean(process.exitCode);

    for (const slug of slugs) {
        const previous = currentBySlug.get(slug) ?? null;
        const fresh = freshBySlug.get(slug);
        const warnings: string[] = colorsOnly ? [] : [...(fresh?.warnings ?? [])];
        if (!previous && colorsOnly) {
            console.log("Novo modelo encontrado (cadastro fora do modo somente cores):", slug);
            continue;
        }
        if (!previous && !fresh) continue;
        try {
            let changes: Record<string, unknown> =
                previous && !imagesOnly ? planData(previous, fresh, colorsOnly) : {};
            const candidate = previous
                ? ({ ...previous, ...changes } as Motorcycle)
                : createMotorcycle(fresh!);

            if (fresh && fresh.colors.length && previous?.colorVariants?.length) {
                const official = new Set(normalizeColors(fresh.colors).map((v) => v.id.toLowerCase()));
                for (const variant of previous.colorVariants) {
                    const normalized = normalizeColors([variant.name])[0]?.id.toLowerCase();
                    if (
                        !official.has(variant.id.toLowerCase()) &&
                        (!normalized || !official.has(normalized))
                    ) {
                        warnings.push("Cor não vista na coleta atual, preservada: " + variant.name);
                    }
                }
            }
            if (fresh && !fresh.colors.length)
                warnings.push("Sem cores na fonte. Confira o site da marca.");

            const imagePlan = await planImages(
                candidate,
                previous,
                (key) => bucket.getPublicUrl(key).data.publicUrl,
            );
            const final = {
                ...candidate,
                colorVariants: imagePlan.variants,
                images: imagePlan.images,
            };

            if (!previous) {
                changes = { ...final };
            } else {
                changes.colorVariants = final.colorVariants;
                changes.images = final.images;
                changes = Object.fromEntries(
                    Object.entries(changes).filter(
                        ([field, value]) => !same(previous[field as keyof MotorcycleRow], value),
                    ),
                );
            }

            const plan: ChangePlan = {
                slug,
                previous,
                changes,
                uploads: imagePlan.uploads,
                warnings: [...warnings, ...imagePlan.warnings],
            };
            reviewed.push(plan);
            if (!apply || !Object.keys(changes).length) printPlan(plan, verbose);
            if (Object.keys(changes).length) plans.push(plan);
        } catch (error) {
            failed = true;
            console.error("Falha no planejamento de", slug, error);
        }
    }

    console.log(
        "\nRESUMO | " +
            plans.length +
            " modelo(s) pendente(s) | " +
            plans.reduce((total, plan) => total + plan.uploads.length, 0) +
            " arquivo(s) para enviar.",
    );
    if (!apply) await saveReview(reviewed, model, failed);
    if (!apply || !plans.length) {
        if (!apply && plans.length)
            console.log("Simulação concluída. Para revisar e publicar, adicione --apply.");
        if (failed) process.exitCode = 1;
        return;
    }

    const rl = createInterface({ input: stdin, output: stdout });
    try {
        for (const plan of plans) {
            printPlan(plan, verbose);
            const answer = (await rl.question("Aplicar estas mudanças? [s/N] ")).trim().toLowerCase();
            if (answer !== "s" && answer !== "sim") {
                console.log("Ignorada:", plan.slug);
                continue;
            }
            try {
                await publish(plan);
                console.log("Atualizada:", plan.slug);
            } catch (error) {
                failed = true;
                console.error("Falha:", plan.slug, error);
            }
        }
    } finally {
        rl.close();
    }
    if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    main().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });

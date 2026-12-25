import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type { Motorcycle } from "../../src/types/motorcycle";
import { collectMotorcycles } from "../scrapers/index.ts";
import { normalizeColors } from "../scrapers/normalizers/normalizeColors.ts";
import { createMotorcycle, planData, same, type MotorcycleRow } from "../database/sync.ts";
import { planImages, type PlannedUpload } from "../storage/upload-images.ts";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Credenciais não encontradas em .env.seed.");

const supabase = createClient(url, key);
const bucket = supabase.storage.from("motorcycles");
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const imagesOnly = args.includes("--images-only");
const colorsOnly = imagesOnly || args.includes("--colors-only");
const modelArg = args.indexOf("--model");
const model = modelArg >= 0 ? args[modelArg + 1] : undefined;

if (modelArg >= 0 && (!model || model.startsWith("--"))) {
    throw new Error("Informe o slug depois de --model.");
}

interface ChangePlan {
    slug: string;
    previous: MotorcycleRow | null;
    changes: Record<string, unknown>;
    uploads: PlannedUpload[];
    warnings: string[];
}

async function loadCatalog(): Promise<MotorcycleRow[]> {
    if (model) {
        const { data, error } = await supabase.from("motorcycles")
            .select("*").eq("slug", model).maybeSingle();
        if (error) throw error;
        return data ? [data as MotorcycleRow] : [];
    }

    const rows: MotorcycleRow[] = [];
    const pageSize = 100;
    for (let page = 0; ; page++) {
        const { data, error } = await supabase.from("motorcycles")
            .select("*").order("slug").range(page * pageSize, (page + 1) * pageSize - 1);
        if (error) throw error;
        rows.push(...data as MotorcycleRow[]);
        if (data.length < pageSize) return rows;
    }
}

function printPlan(plan: ChangePlan) {
    console.log("\n" + plan.slug);
    for (const warning of plan.warnings) console.log("  AVISO:", warning);

    if (!plan.previous) {
        console.log("  Novo modelo:");
        console.dir(plan.changes, { depth: null });
    } else {
        for (const [field, after] of Object.entries(plan.changes)) {
            console.log("  Alteração:", field);
            console.dir({
                antes: plan.previous[field as keyof MotorcycleRow],
                depois: after,
            }, { depth: null });
        }
    }
    for (const image of plan.uploads) console.log("  Imagem nova/alterada:", image.name);
    if (!Object.keys(plan.changes).length && !plan.uploads.length) console.log("  Sem alterações.");
}

async function publish(plan: ChangePlan) {
    // Confere o registro antes de enviar imagens, evitando aplicar um plano antigo.
    const { data: current, error: readError } = await supabase.from("motorcycles")
        .select("*").eq("slug", plan.slug).maybeSingle();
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
        query = plan.previous.updated_at === null
            ? query.is("updated_at", null)
            : query.eq("updated_at", plan.previous.updated_at);
        const { data, error } = await query.select("slug").maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("Registro alterado durante o upload; banco não modificado por este plano.");
    }
}

async function main() {
    console.log("\nMOTOVERSE UPDATE ENGINE");
    console.log("Modo:", apply ? "Revisão e aprovação" : "Simulação (sem alterar Supabase)");
    if (apply && (!stdin.isTTY || !stdout.isTTY)) {
        throw new Error("--apply exige um terminal interativo para a aprovação.");
    }

    // Usa somente os resultados dessa execução; nunca um JSON antigo.
    const collected = imagesOnly ? [] : await collectMotorcycles();
    if (!imagesOnly && !collected.length) {
        throw new Error("Nenhuma coleta válida. Nenhuma atualização será aplicada.");
    }

    const freshBySlug = new Map(collected
        .filter(m => !model || m.slug === model)
        .map(m => [m.slug, m]));

    const currentRows = await loadCatalog();
    const currentBySlug = new Map(currentRows.map(row => [row.slug, row]));
    const slugs = new Set([...currentBySlug.keys(), ...freshBySlug.keys()]);
    const plans: ChangePlan[] = [];
    let failed = false;

    for (const slug of slugs) {
        const previous = currentBySlug.get(slug) ?? null;
        const fresh = freshBySlug.get(slug);
        const warnings: string[] = [];
        if (!previous && colorsOnly) {
            console.log("Novo modelo encontrado (cadastro fora do modo somente cores):", slug);
            continue;
        }
        if (!previous && !fresh) continue;
        try {
            let changes: Record<string, unknown> = previous ? planData(previous, fresh, colorsOnly) : {};
            const candidate = previous
                ? { ...previous, ...changes } as Motorcycle
                : createMotorcycle(fresh!);

            if (fresh && fresh.colors.length && previous?.colorVariants?.length) {
                const official = new Set(normalizeColors(fresh.colors).map(v => v.id.toLowerCase()));
                for (const variant of previous.colorVariants) {
                    const normalized = normalizeColors([variant.name])[0]?.id.toLowerCase();
                    if (!official.has(variant.id.toLowerCase()) && (!normalized || !official.has(normalized))) {
                        warnings.push("Cor não vista na coleta atual, preservada: " + variant.name);
                    }
                }
            }
            if (!imagesOnly && !fresh) warnings.push("Sem nova coleta válida para este slug; só imagens e cores já conhecidas.");

            const imagePlan = await planImages(candidate, previous, key => bucket.getPublicUrl(key).data.publicUrl);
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
                changes = Object.fromEntries(Object.entries(changes).filter(([field, value]) =>
                    !same(previous[field as keyof MotorcycleRow], value)));
            }

            const plan: ChangePlan = {
                slug, previous, changes, uploads: imagePlan.uploads,
                warnings: [...warnings, ...imagePlan.warnings],
            };
            printPlan(plan);
            if (Object.keys(changes).length) plans.push(plan);
        } catch (error) {
            failed = true;
            console.error("Falha no planejamento de", slug, error);
        }
    }

    console.log("\nModelos com atualizações pendentes:", plans.length);
    if (!apply || !plans.length) {
        if (!apply && plans.length) console.log("Para revisar e publicar: execute novamente com --apply.");
        if (failed) process.exitCode = 1;
        return;
    }

    const rl = createInterface({ input: stdin, output: stdout });
    try {
        for (const plan of plans) {
            printPlan(plan);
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

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});

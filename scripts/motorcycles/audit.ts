import { mkdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

import { catalogClient } from "../database/client.ts";

import {
    planData,
    same,
    type MotorcycleRow,
} from "../database/sync.ts";

import {
    collectMotorcycles,
    type CollectedMotorcycle,
} from "../scrapers/index.ts";

type Kind = "number" | "text" | "boolean" | "technologies";

type Field = readonly [
    path: string,
    label: string,
    kind: Kind,
    unit?: string
];

const fields: readonly Field[] = [
    ["price", "Preço de referência", "number", "R$"],

    // MOTOR

    ["engine.type", "Tipo de motor", "text"],
    ["engine.displacement", "Cilindrada", "number", "cc"],
    ["engine.cylinders", "Cilindros", "number"],
    ["engine.valves", "Válvulas", "number"],
    ["engine.valveSystem", "Sistema de válvulas", "text"],
    ["engine.power", "Potência", "number", "cv"],
    ["engine.powerRpm", "Rotação da potência máxima", "number", "rpm"],
    ["engine.torque", "Torque", "number", "kgf·m"],
    ["engine.torqueRpm", "Rotação do torque máximo", "number", "rpm"],
    ["engine.cooling", "Refrigeração", "text"],
    ["engine.transmission", "Marchas", "number"],
    ["engine.compressionRatio", "Taxa de compressão", "text"],
    ["engine.bore", "Diâmetro do cilindro", "number", "mm"],
    ["engine.stroke", "Curso do pistão", "number", "mm"],
    ["engine.fuelSystem", "Alimentação", "text"],
    ["engine.lubrication", "Lubrificação", "text"],
    ["engine.starter", "Partida", "text"],
    ["engine.ignition", "Ignição", "text"],
    ["engine.clutch", "Embreagem", "text"],
    ["engine.finalDrive", "Transmissão final", "text"],

    // DIMENSÕES

    ["dimensions.weight", "Peso em ordem de marcha", "number", "kg"],
    ["dimensions.dryWeight", "Peso a seco", "number", "kg"],
    ["dimensions.seatHeight", "Altura do assento", "number", "mm"],
    ["dimensions.fuelCapacity", "Capacidade do tanque", "number", "L"],
    ["dimensions.length", "Comprimento", "number", "mm"],
    ["dimensions.width", "Largura", "number", "mm"],
    ["dimensions.height", "Altura", "number", "mm"],
    ["dimensions.wheelbase", "Entre-eixos", "number", "mm"],
    ["dimensions.groundClearance", "Vão livre do solo", "number", "mm"],

    // FREIOS

    ["brakes.front", "Tipo de freio dianteiro", "text"],
    ["brakes.rear", "Tipo de freio traseiro", "text"],
    ["brakes.frontDiameter", "Diâmetro do freio dianteiro", "number", "mm"],
    ["brakes.rearDiameter", "Diâmetro do freio traseiro", "number", "mm"],
    ["brakes.frontCaliper", "Pinça dianteira", "text"],
    ["brakes.rearCaliper", "Pinça traseira", "text"],
    ["brakes.abs", "ABS", "boolean"],

    // SUSPENSÃO

    ["suspension.front", "Suspensão dianteira", "text"],
    ["suspension.rear", "Suspensão traseira", "text"],
    ["suspension.frontDiameter", "Diâmetro da suspensão dianteira", "number", "mm"],
    ["suspension.frontTravel", "Curso da roda dianteira", "number", "mm"],
    ["suspension.rearTravel", "Curso da roda traseira", "number", "mm"],

    // PNEUS E TECNOLOGIAS

    ["tires.front", "Pneu dianteiro", "text"],
    ["tires.rear", "Pneu traseiro", "text"],
    ["technologies", "Tecnologias e descrições", "technologies"],
];

type Status =
    | "OK"
    | "PREENCHER"
    | "PESQUISAR"
    | "CONFLITO"
    | "REVISAR"
    | "SEM_CONFIRMACAO";

const statuses: Record<Status, string> = {
    OK: "Sem mudanças",
    PREENCHER: "Disponível na coleta",
    PESQUISAR: "Pesquisar",
    CONFLITO: "Conflito na fonte",
    REVISAR: "Revisar alteração",
    SEM_CONFIRMACAO: "Sem confirmação na coleta",
};

function read(value: unknown, path: string): unknown {
    return path.split(".").reduce<unknown>(
        (parent, part) =>
            parent && typeof parent === "object"
                ? (parent as Record<string, unknown>)[part]
                : undefined,
        value,
    );
}

function present(value: unknown, kind: Kind): boolean {
    if (kind === "number") {
        return (
            typeof value === "number" &&
            Number.isFinite(value) &&
            value > 0
        );
    }

    if (kind === "boolean") {
        return typeof value === "boolean";
    }

    if (kind === "technologies") {
        return (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every(t =>
                present(read(t, "name"), "text") &&
                present(read(t, "description"), "text")
            )
        );
    }

    if (typeof value !== "string") return false;

    const text = value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();

    return (
        !!text &&
        !/^(?:n\/?[ad]|nao (?:informado|disponivel|confirmado)|a confirmar|desconhecido|indisponivel|null|undefined|[-—])$/.test(text)
    );
}

function display(value: unknown, field: Field): string {
    const [, , kind, unit] = field;

    if (!present(value, kind)) return "Não informado";

    if (typeof value === "boolean") {
        return value ? "Sim" : "Não";
    }

    if (typeof value === "number") {
        return unit === "R$"
            ? value.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
            })
            : value.toLocaleString("pt-BR") +
                (unit ? " " + unit : "");
    }

    if (Array.isArray(value)) {
        return value.map(t =>
            String(read(t, "name")) +
            " — " +
            String(read(t, "description"))
        ).join(" | ");
    }

    return String(value);
}

const conflictPaths: Record<string, string> = {
    "specifications.rearBrake": "brakes.rear",
    "features.dashboard": "technologies",
    "technologies.KIPASS": "technologies",
};

export function auditMotorcycle(
    current: MotorcycleRow,
    fresh?: CollectedMotorcycle
) {
    // Não compara dados de outro modelo ou ano.

    if (fresh?.slug !== current.slug) {
        fresh = undefined;
    }

    const warnings = fresh?.validation.warnings ?? [];

    const candidate = fresh
        ? {
            ...current,
            ...planData(current, fresh, false),
        }
        : current;

    const title = [
        current.brand,
        current.model,
        current.year,
    ].join(" ");

    const results = fields.map(field => {
        const [path, label, kind] = field;

        const currentValue = read(current, path);

        const candidateValue = read(candidate, path);

        const available = read(fresh, path);

        const populated = present(currentValue, kind);

        const verified =
            present(available, kind) &&
            !(
                path === "price" &&
                fresh?.brand === "Yamaha" &&
                (
                    fresh.includesFreight !== false ||
                    !fresh.priceSource
                )
            );

        const conflicts = warnings
            .filter(w => conflictPaths[w.field] === path)
            .map(w => w.message);

        let status: Status;

        if (conflicts.length) {
            status = "CONFLITO";
        } else if (!populated) {
            status =
                verified && present(candidateValue, kind)
                    ? "PREENCHER"
                    : "PESQUISAR";
        } else if (!verified) {
            status = "SEM_CONFIRMACAO";
        } else if (!same(currentValue, candidateValue)) {
            status = "REVISAR";
        } else {
            status = "OK";
        }

        const proposed =
            status === "PREENCHER" ||
            status === "REVISAR";

        return {
            path,
            label,
            status,
            populated,

            current: currentValue ?? null,

            proposed: proposed
                ? candidateValue
                : null,

            currentText: display(currentValue, field),

            proposedText: proposed
                ? display(candidateValue, field)
                : "—",

            conflicts,

            priceSource:
                path === "price" && verified
                    ? fresh?.priceSource ?? null
                    : null,

            researchQuery:
                status === "PESQUISAR" ||
                status === "CONFLITO"
                    ? title + " " + label + " ficha técnica Brasil"
                    : null,
        };
    });

    const missing = results.filter(
        f => !f.populated
    ).length;

    return {
        slug: current.slug,
        title,

        collected: !!fresh,

        source:
            fresh?.source ??
            (current.sources ?? [])[0]?.url ??
            null,

        warnings: warnings.map(w => w.message),

        fields: results,

        total: results.length,

        missing,

        completeness: Math.round(
            (1 - missing / results.length) * 100
        ),

        conflicts: results.filter(
            f => f.status === "CONFLITO"
        ).length,

        fill: results.filter(
            f => f.status === "PREENCHER"
        ).length,

        research: results.filter(
            f => f.status === "PESQUISAR"
        ).length,

        review: results.filter(
            f => f.status === "REVISAR"
        ).length,

        unconfirmed: results.filter(
            f => f.status === "SEM_CONFIRMACAO"
        ).length,
    };
}

type ModelAudit = ReturnType<typeof auditMotorcycle>;

// SUPABASE: SOMENTE LEITURA

async function loadCatalog(
    model?: string
): Promise<MotorcycleRow[]> {
    const db = catalogClient(false);

    if (model) {
        const { data, error } = await db
            .from("motorcycles")
            .select("*")
            .eq("slug", model)
            .maybeSingle();

        if (error) throw error;

        return data ? [data as MotorcycleRow] : [];
    }

    const rows: MotorcycleRow[] = [];

    for (let offset = 0; ; offset += 100) {
        const { data, error } = await db
            .from("motorcycles")
            .select("*")
            .order("slug")
            .range(offset, offset + 99);

        if (error) throw error;

        rows.push(...data as MotorcycleRow[]);

        if (data.length < 100) return rows;
    }
}

// RELATÓRIO HTML

const h = (value: unknown) =>
    String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

function link(source: string | null) {
    try {
        const url = new URL(source ?? "");

        return (
            url.protocol === "https:" &&
            !url.username &&
            !url.password
        )
            ? '<a href="' + h(url.href) +
                '" target="_blank" rel="noopener noreferrer">' +
                'Abrir fonte ↗</a>'
            : "";
    } catch {
        return "";
    }
}

async function saveAudit(
    models: ModelAudit[],
    catalogOnly: boolean,
    failed: boolean,
    newModels: string[]
) {
    const totals = models.reduce(
        (sum, m) => ({
            missing: sum.missing + m.missing,
            fill: sum.fill + m.fill,
            research: sum.research + m.research,
            conflicts: sum.conflicts + m.conflicts,
            review: sum.review + m.review,
            unconfirmed: sum.unconfirmed + m.unconfirmed,
        }),
        {
            missing: 0,
            fill: 0,
            research: 0,
            conflicts: 0,
            review: 0,
            unconfirmed: 0,
        }
    );

    const report = {
        generatedAt: new Date().toISOString(),
        catalogOnly,
        failed,
        newModels,
        totals,
        models,
    };

    const cards = models.map(m => `
        <section>
            <h2>${h(m.title)}</h2>

            <p>
                ${m.completeness}% dos campos preenchidos ·
                ${m.missing}/${m.total} ausentes ·
                ${m.collected
                    ? "Coleta disponível"
                    : "Sem coleta correspondente"}
                ${link(m.source)}
            </p>

            <table>
                <thead>
                    <tr>
                        <th>Campo</th>
                        <th>Supabase</th>
                        <th>Proposto</th>
                        <th>Estado</th>
                    </tr>
                </thead>

                <tbody>
                    ${m.fields
                        .filter(f => f.status !== "OK")
                        .map(f => `
                            <tr>
                                <th>
                                    ${h(f.label)}
                                    <small>${h(f.path)}</small>
                                </th>

                                <td>${h(f.currentText)}</td>

                                <td>
                                    ${h(f.proposedText)}
                                    ${f.proposed !== null
                                        ? link(f.priceSource)
                                        : ""}
                                </td>

                                <td class="${f.status}">
                                    ${h(statuses[f.status])}

                                    ${f.conflicts.map(
                                        w => "<small>" +
                                            h(w) +
                                            "</small>"
                                    ).join("")}

                                    ${f.researchQuery
                                        ? "<small>Pesquisar: " +
                                            h(f.researchQuery) +
                                            "</small>"
                                        : ""}
                                </td>
                            </tr>
                        `).join("")}
                </tbody>
            </table>

            ${m.fields.every(f => f.status === "OK")
                ? "<p>Nenhuma pendência nos campos auditados.</p>"
                : ""}

            ${m.warnings.length
                ? `
                    <details>
                        <summary>Avisos da coleta</summary>
                        <ul>
                            ${m.warnings.map(
                                w => "<li>" + h(w) + "</li>"
                            ).join("")}
                        </ul>
                    </details>
                `
                : ""}
        </section>
    `).join("");

    const page = `
        <!doctype html>

        <html lang="pt-BR">
        <head>
            <meta charset="utf-8">

            <meta name="viewport"
                  content="width=device-width,initial-scale=1">

            <meta http-equiv="Content-Security-Policy"
                  content="default-src 'none'; style-src 'unsafe-inline'">

            <title>MotoVerse | Auditoria técnica</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;
                    background: #09090b;
                    color: #f4f4f5;
                    font: 15px system-ui;
                }

                main {
                    max-width: 1150px;
                    margin: auto;
                    padding: 30px 18px;
                }

                h1 {
                    font-size: 32px;
                }

                h2 {
                    font-size: 20px;
                    margin: 0;
                }

                .brand {
                    color: #f44458;
                    font-weight: bold;
                }

                p, small {
                    color: #a1a1aa;
                }

                .stats {
                    display: grid;
                    grid-template-columns:
                        repeat(auto-fit, minmax(132px, 1fr));
                    gap: 8px;
                }

                .stats div, section {
                    background: #18181b;
                    border: 1px solid #303036;
                    border-radius: 10px;
                    padding: 16px;
                }

                .stats b {
                    display: block;
                    font-size: 26px;
                }

                section {
                    margin-top: 18px;
                    overflow-x: auto;
                }

                table {
                    border-collapse: collapse;
                    width: 100%;
                    min-width: 680px;
                    text-align: left;
                }

                th, td {
                    border-bottom: 1px solid #303036;
                    padding: 10px;
                    vertical-align: top;
                    overflow-wrap: anywhere;
                }

                thead {
                    background: #27272a;
                }

                small {
                    display: block;
                    margin-top: 5px;
                    font-size: 12px;
                }

                a {
                    color: #8db9ff;
                    margin-left: 8px;
                }

                .PREENCHER {
                    color: #86efac;
                }

                .PESQUISAR, .REVISAR {
                    color: #facc15;
                }

                .CONFLITO {
                    color: #fda4af;
                }

                .SEM_CONFIRMACAO {
                    color: #a1a1aa;
                }

                details {
                    margin-top: 14px;
                }
            </style>
        </head>

        <body>
            <main>
                <span class="brand">
                    MOTOVERSE / ADMINISTRAÇÃO
                </span>

                <h1>Auditoria técnica</h1>

                <p>
                    Somente leitura ·
                    ${catalogOnly
                        ? "Catálogo sem coleta"
                        : "Comparação com coleta oficial"}
                    · ${h(report.generatedAt)}
                </p>

                <div class="stats">
                    ${Object.entries({
                        "Modelos": models.length,
                        "Campos ausentes": totals.missing,
                        "Disponíveis": totals.fill,
                        "Para pesquisar": totals.research,
                        "Conflitos": totals.conflicts,
                        "Revisar": totals.review,
                    }).map(([label, n]) => `
                        <div>
                            <small>${h(label)}</small>
                            <b>${n}</b>
                        </div>
                    `).join("")}
                </div>

                <p>
                    Campos preenchidos não significam dados verificados.
                    Nenhum dado foi publicado.
                </p>

                ${failed
                    ? "<p>Coleta incompleta: consulte o terminal.</p>"
                    : ""}

                ${newModels.length
                    ? "<p>Modelos coletados ainda não cadastrados: " +
                        h(newModels.join(", ")) +
                        "</p>"
                    : ""}

                ${cards || "<p>Nenhum modelo cadastrado.</p>"}
            </main>
        </body>
        </html>
    `;

    await mkdir("reports", {
        recursive: true,
    });

    await writeFile(
        "reports/audit.json",
        JSON.stringify(report, null, 2)
    );

    await writeFile(
        "reports/audit.html",
        page
    );

    console.log(
        "\nRESUMO | " +
        models.length + " modelo(s) | " +
        totals.missing + " campo(s) ausente(s) | " +
        totals.fill + " disponível(is) | " +
        totals.research + " para pesquisar | " +
        totals.conflicts + " conflito(s)"
    );

    console.log(
        "Relatórios: reports/audit.html e reports/audit.json"
    );
}

// EXECUÇÃO

export async function main(
    argv = process.argv.slice(2)
) {
    const { values } = parseArgs({
        args: argv,

        options: {
            model: { type: "string" },
            "catalog-only": { type: "boolean" },
        },
    });

    const model = values.model;

    const catalogOnly = values["catalog-only"] ?? false;

    if (
        model !== undefined &&
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(model)
    ) {
        throw new Error("Slug inválido.");
    }

    console.log(
        "\nMOTOVERSE | AUDITORIA TÉCNICA — somente leitura"
    );

    const rows = await loadCatalog(model);

    if (model && !rows.length) {
        throw new Error("Modelo não cadastrado: " + model);
    }

    let fresh: CollectedMotorcycle[] = [];

    let failed = false;

    if (!catalogOnly && rows.length) {
        try {
            fresh = await collectMotorcycles({
                model,

                verbose: false,

                sourceUrls: model
                    ? (rows[0]?.sources ?? []).map(s => s.url)
                    : [],
            });

            failed = Boolean(process.exitCode);
        } catch (error) {
            failed = true;

            console.error(
                "Coleta indisponível:",
                error instanceof Error
                    ? error.message
                    : String(error)
            );
        }
    }

    const bySlug = new Map(
        fresh.map(m => [m.slug, m])
    );

    const models = rows.map(
        row => auditMotorcycle(row, bySlug.get(row.slug))
    );

    const newModels = fresh
        .filter(f => !rows.some(r => r.slug === f.slug))
        .map(f => f.slug);

    for (const m of models) {
        console.log("\n" + m.title.toUpperCase());

        console.log(
            "  Preenchimento: " +
            m.completeness + "% (" +
            (m.total - m.missing) + "/" +
            m.total + ")"
        );

        console.log(
            "  Fonte: " +
            (m.collected
                ? "coletada"
                : "sem coleta correspondente")
        );

        for (const f of m.fields.filter(
            f =>
                f.status !== "OK" &&
                f.status !== "SEM_CONFIRMACAO"
        )) {
            console.log(
                "  [" + f.status + "] " +
                f.label +
                (f.proposedText !== "—"
                    ? " · " +
                        f.currentText +
                        " → " +
                        f.proposedText
                    : "")
            );

            for (const warning of f.conflicts) {
                console.log("    " + warning);
            }
        }

        console.log(
            "  Cadastrados sem confirmação: " +
            m.unconfirmed
        );

        for (const warning of m.warnings) {
            if (!m.fields.some(
                f => f.conflicts.includes(warning)
            )) {
                console.log("  AVISO: " + warning);
            }
        }
    }

    await saveAudit(
        models,
        catalogOnly,
        failed,
        newModels
    );

    if (failed) process.exitCode = 1;
}

if (
    process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href
) {
    main().catch(error => {
        console.error(error);
        process.exitCode = 1;
    });
}
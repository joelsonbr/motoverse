import { mkdir, writeFile } from "node:fs/promises";
import { describePlan, type ChangePlan } from "./report.ts";

const html = (value: string | number) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function sourceLink(url?: string) {
    if (!url) return "";

    try {
        const parsed = new URL(url);

        if (
            parsed.protocol !== "https:" ||
            parsed.username ||
            parsed.password
        ) {
            return "";
        }

        return `
            <a href="${html(parsed.href)}"
               target="_blank"
               rel="noopener noreferrer">
                Abrir fonte ↗
            </a>
        `;
    } catch {
        return "";
    }
}

export async function saveReview(
    plans: ChangePlan[],
    model: string | undefined,
    failed: boolean
) {
    const generatedAt = new Date().toISOString();

    const data = plans.map(plan => ({
        plan,
        view: describePlan(plan),
    }));

    const pending = plans.filter(
        p => Object.keys(p.changes).length
    );

    const notices = plans
        .filter(p => p.warnings.length)
        .map(({ slug, warnings }) => ({ slug, warnings }));

    const report = {
        generatedAt,
        model: model ?? null,
        failed,
        notices,
        pending: pending.map(p => ({
            slug: p.slug,
            fields: Object.keys(p.changes),
            uploads: p.uploads.length,
        })),
    };

    const uploads = plans.reduce(
        (sum, p) => sum + p.uploads.length,
        0
    );

    const mode = process.argv.includes("--images-only")
        ? "--images-only"
        : process.argv.includes("--colors-only")
            ? "--colors-only"
            : "";

    const cards = data
        .slice()
        .sort(
            (a, b) =>
                Number(b.view.changed) - Number(a.view.changed)
        )
        .map(({ plan, view: r }) => {
            const sections = r.sections.map(s => `
                <h3>${html(s.title)}</h3>

                <div class="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Campo</th>
                                <th>Atual</th>
                                <th>Proposto</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${s.rows.map(row => `
                                <tr>
                                    <th scope="row">
                                        ${html(row.label)}
                                        ${sourceLink(row.url)}
                                    </th>

                                    <td class="old">
                                        ${html(row.before)}
                                    </td>

                                    <td class="new">
                                        ${html(row.after)}
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            `).join("");

            const colors = r.variants.length || r.colorsChanged
                ? `
                    <h3>
                        Cores ·
                        ${r.colorsChanged ? r.oldColorCount + " → " : ""}
                        ${r.variants.length}
                    </h3>

                    <div class="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Variante</th>
                                    <th>Estado</th>
                                    <th>Imagens</th>
                                    <th>Envios</th>
                                </tr>
                            </thead>

                            <tbody>
                                ${r.variants.map(v => `
                                    <tr>
                                        <th scope="row">
                                            ${html(v.name)}
                                            <small>${html(v.id)}</small>
                                        </th>

                                        <td>${html(v.status)}</td>
                                        <td>${v.photos}/6</td>
                                        <td>${v.uploads}</td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>

                    ${r.removedColors.length
                        ? "<p>Removidas: " +
                            html(r.removedColors.join(", ")) +
                            "</p>"
                        : ""
                    }

                    ${!r.variants.length && r.legacyColors.length
                        ? "<p>" +
                            html(r.legacyColors.join(", ")) +
                            "</p>"
                        : ""
                    }
                `
                : "";

            const command =
                !failed &&
                r.changed &&
                /^[a-z0-9-]+$/.test(plan.slug)
                    ? `
                        <p class="command-label">
                            Revisar e publicar no terminal
                        </p>

                        <code>npm run motorcycles:update -- --model ${html(plan.slug)}${mode ? " " + mode : ""} --apply</code>
                    `
                    : "";

            return `
                <details class="model" ${r.changed ? "open" : ""}>
                    <summary>
                        <span>
                            ${html(r.title)}
                            <small>${html(plan.slug)}</small>
                        </span>

                        <span class="badge ${r.changed ? "pending" : ""}">
                            ${r.isNew
                                ? "Novo modelo"
                                : r.changed
                                    ? "Revisar"
                                    : "Sem alterações"
                            }
                        </span>
                    </summary>

                    <div class="model-body">
                        ${sections}
                        ${colors}

                        ${r.galleryChanged
                            ? `<p>
                                Galeria do catálogo:
                                ${r.oldGalleryCount} →
                                ${r.galleryCount} imagens
                               </p>`
                            : ""
                        }

                        <p class="meta">
                            Upload: ${r.uploads} arquivo(s)
                            ${r.uploads ? " · " + r.uploadKb + " KB" : ""}
                        </p>

                        ${r.warnings.length
                            ? `
                                <aside>
                                    <strong>
                                        Avisos (${r.warnings.length})
                                    </strong>

                                    <ul>
                                        ${r.warnings.map(
                                            w => "<li>" + html(w) + "</li>"
                                        ).join("")}
                                    </ul>
                                </aside>
                            `
                            : ""
                        }

                        ${command}
                    </div>
                </details>
            `;
        }).join("");

    const page = `
        <!doctype html>
        <html lang="pt-BR">
        <head>
            <meta charset="utf-8">

            <meta name="viewport"
                  content="width=device-width, initial-scale=1">

            <meta http-equiv="Content-Security-Policy"
                  content="default-src 'none'; style-src 'unsafe-inline'">

            <title>MotoVerse | Revisão do catálogo</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    background: #09090b;
                    color: #f4f4f5;
                    font: 15px system-ui;
                    margin: 0;
                }

                main {
                    max-width: 1120px;
                    margin: auto;
                    padding: 32px 20px 60px;
                }

                header {
                    margin-bottom: 24px;
                }

                h1 {
                    font-size: clamp(26px, 4vw, 39px);
                    margin: 12px 0;
                }

                h3 {
                    margin: 22px 0 10px;
                }

                .brand {
                    color: #ff5360;
                    font-weight: 800;
                    letter-spacing: .08em;
                }

                .meta, small {
                    color: #a1a1aa;
                }

                small {
                    display: block;
                    font-size: 12px;
                    margin-top: 4px;
                    overflow-wrap: anywhere;
                }

                .stats {
                    display: grid;
                    grid-template-columns:
                        repeat(auto-fit, minmax(140px, 1fr));
                    gap: 10px;
                    margin: 24px 0;
                }

                .stats div,
                .model {
                    border: 1px solid #303036;
                    background: #151518;
                    border-radius: 12px;
                }

                .stats div {
                    padding: 15px;
                }

                .stats strong {
                    display: block;
                    font-size: 29px;
                }

                .model {
                    margin: 12px 0;
                    overflow: hidden;
                }

                summary {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 14px;
                    cursor: pointer;
                    padding: 18px;
                    font-weight: 700;
                }

                .model-body {
                    padding: 0 18px 18px;
                    border-top: 1px solid #303036;
                }

                .badge {
                    font-size: 12px;
                    background: #283a31;
                    color: #b5f0ca;
                    border-radius: 6px;
                    padding: 6px 10px;
                    white-space: nowrap;
                }

                .pending {
                    background: #46262c;
                    color: #ffb5ba;
                }

                .table-wrap {
                    overflow-x: auto;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 460px;
                    text-align: left;
                }

                th, td {
                    border-bottom: 1px solid #303036;
                    padding: 10px 12px;
                    vertical-align: top;
                    overflow-wrap: anywhere;
                }

                thead {
                    background: #232328;
                    color: #c5c5ce;
                    font-size: 12px;
                }

                tbody th {
                    width: 25%;
                }

                td {
                    line-height: 1.55;
                }

                .old {
                    color: #c0c0c8;
                }

                .new {
                    color: #a8ebbd;
                }

                a {
                    color: #8db9ff;
                    display: block;
                    font-size: 12px;
                    margin-top: 6px;
                }

                aside {
                    background: #2a2216;
                    color: #f5d995;
                    border: 1px solid #654c26;
                    padding: 14px;
                    border-radius: 8px;
                    margin: 14px 0;
                }

                aside ul {
                    margin-bottom: 0;
                    padding-left: 18px;
                }

                li + li {
                    margin-top: 5px;
                }

                code {
                    display: block;
                    background: #09090b;
                    color: #acf0cd;
                    border-radius: 8px;
                    padding: 12px;
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                }

                .command-label {
                    font-weight: 600;
                    margin-top: 20px;
                }
            </style>
        </head>

        <body>
            <main>
                <header>
                    <span class="brand">
                        MOTOVERSE / ADMINISTRAÇÃO
                    </span>

                    <h1>Revisão do catálogo</h1>

                    <p class="meta">
                        ${html(model ?? "Todos os modelos coletados")}
                        ·
                        ${html(new Date(generatedAt).toLocaleString(
                            "pt-BR",
                            { timeZone: "America/Sao_Paulo" }
                        ))}
                        · Simulação
                    </p>
                </header>

                <div class="stats">
                    <div>
                        <small>Analisados</small>
                        <strong>${plans.length}</strong>
                    </div>

                    <div>
                        <small>Com mudanças</small>
                        <strong>${pending.length}</strong>
                    </div>

                    <div>
                        <small>Com avisos</small>
                        <strong>${notices.length}</strong>
                    </div>

                    <div>
                        <small>Uploads pendentes</small>
                        <strong>${uploads}</strong>
                    </div>
                </div>

                ${failed
                    ? "<aside>Coleta ou análise incompleta. Consulte o terminal e simule novamente.</aside>"
                    : ""
                }

                <p class="meta">
                    Nenhuma alteração foi enviada ao Supabase.
                    Confira os valores e confirme no terminal.
                </p>

                ${cards || "<p>Nenhum modelo analisado.</p>"}
            </main>
        </body>
        </html>
    `;

    await mkdir("reports", { recursive: true });

    await writeFile(
        "reports/review.json",
        JSON.stringify(report, null, 2)
    );

    await writeFile("reports/review.html", page);

    console.log("Revisão local disponível em reports/review.html");
}
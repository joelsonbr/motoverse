import { mkdir, writeFile } from "node:fs/promises";
import { formatPlan, type ChangePlan } from "./report.ts";

function escapeHtml(value: string) {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export async function saveReview(plans: ChangePlan[], model: string | undefined, failed: boolean) {
    const generatedAt = new Date().toISOString();
    const pending = plans.filter((p) => Object.keys(p.changes).length);
    const notices = plans
        .filter((p) => p.warnings.length)
        .map(({ slug, warnings }) => ({ slug, warnings }));
    const report = {
        generatedAt,
        model: model ?? null,
        failed,
        notices,
        pending: pending.map((p) => ({
            slug: p.slug,
            fields: Object.keys(p.changes),
            uploads: p.uploads.length,
        })),
    };
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>MotoVerse • Revisão</title>
<style>
body{background:#09090b;color:#f5f5f5;font:16px system-ui;max-width:960px;margin:5vh auto;padding:0 5%}
b{color:#ff5360;letter-spacing:.14em}p,small{color:#c2c2cc}details{margin:14px 0;background:#18181b;border-radius:14px;padding:20px}
summary{cursor:pointer;font-weight:600}pre,code{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;font-size:14px}
code{color:#acf0cd}strong{color:#ffb64b}
</style><body><b>MV / REVISÃO DO CATÁLOGO</b>
<h1>${pending.length} modelo(s) com mudanças</h1>
<p>${escapeHtml(model ?? "Todos os modelos coletados")} · ${generatedAt} · Simulação</p>
${failed ? "<strong>Coleta ou análise incompleta. Confira o terminal antes de prosseguir.</strong>" : ""}
<p>Revise os dados e execute o comando indicado no terminal do projeto. Cada modelo pede confirmação.</p>
${plans
    .map((plan) => {
        const changed = Object.keys(plan.changes).length > 0;
        const slug = escapeHtml(plan.slug);
        return `<details ${changed || plan.warnings.length ? "open" : ""}><summary>${slug} · ${changed ? "Revisar" : "Sem alterações"}</summary>
<pre>${escapeHtml(formatPlan(plan).join("\n"))}</pre>
${
    changed && /^[a-z0-9-]+$/.test(plan.slug)
        ? "<code>npm run motorcycles:update -- --model " +
          slug +
          " " +
          process.argv
              .slice(2)
              .filter((a) => ["--colors-only", "--images-only"].includes(a))
              .join(" ") +
          " --apply</code>"
        : ""
}
</details>`;
    })
    .join("")}</body></html>`;
    await mkdir("reports", { recursive: true });
    await writeFile("reports/review.json", JSON.stringify(report, null, 2));
    await writeFile("reports/review.html", html);
    console.log("Revisão local disponível em reports/review.html");
}

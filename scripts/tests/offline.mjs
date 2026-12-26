import { readFileSync } from "node:fs";
const moto = JSON.parse(
    readFileSync(new URL("../../src/demo/models.json", import.meta.url), "utf8"),
).find((m) => m.slug === "kawasaki-ninja-500-se-2026");
process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_PUBLISHABLE_KEY = "anon-test";
global.fetch = async (input, init) => {
    const url = String(input.url ?? input);
    if ((init?.method || input.method || "GET") !== "GET") throw Error("Tentativa de escrita!");
    if (
        url.startsWith("https://example.invalid/rest/v1/motorcycles?") &&
        url.includes("slug=eq." + moto.slug)
    )
        return Response.json([{ ...moto, id: "test", colorVariants: [], updated_at: null }]);
    if (url.endsWith("/ninja-500-se-2026.html"))
        return new Response(`
<meta property="og:title" content="Ninja 500 SE | 2026">
<script>document.loader.modelYear=2026</script><span class="stickybar__price">R$ 44.490</span>
<div class="prodspecs__row"><span class="prodspecs__header">Tipo de motor</span><span class="prodspecs__data">2 cilindros</span></div>
<div class="productsummary__color-name">Lime Green</div>
<div class="productsummary__color-name">Metallic Yellowish Green / Ebony</div>
<div class="productsummary__color-name">Lime Green / Ebony / Pearl Blizzard White</div>`);
    throw Error("URL inesperada " + url);
};

// O ensaio usa arquivos locais e não aceita requisições de gravação.
const { default: assert } = await import("node:assert/strict");
const { mkdtemp, mkdir, cp, rm, readFile } = await import("node:fs/promises");
const { join } = await import("node:path");
const { tmpdir } = await import("node:os");
const cwd = process.cwd();
const sandbox = await mkdtemp(join(tmpdir(), "motoverse-"));
try {
    const folder = "src/assets/motorcycles/kawasaki/ninja-500-se-2026";
    await mkdir(join(sandbox, folder), { recursive: true });
    await cp(join(cwd, folder), join(sandbox, folder), { recursive: true });
    process.chdir(sandbox);
    process.argv = [process.execPath, "update.ts", "--model", moto.slug, "--colors-only"];
    const { main } = await import("../motorcycles/update.ts");
    await main();
    const report = JSON.parse(await readFile("reports/review.json", "utf8"));
    assert.equal(report.failed, false);
    assert.equal(report.pending.length, 1);
    assert.equal(report.pending[0].uploads, 18);
    assert.equal(report.pending[0].slug, moto.slug);
    assert.match(await readFile("reports/review.html", "utf8"), /0 → 3/);
    console.log("OK • simulação isolada");
} finally {
    process.chdir(cwd);
    await rm(sandbox, { recursive: true, force: true });
}

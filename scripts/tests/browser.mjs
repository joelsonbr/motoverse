import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "vite";

const server = await createServer({ mode: "demo", server: { host: "127.0.0.1", port: 5197 } });
await server.listen();
const url = server.resolvedUrls.local[0];
let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const width of [1366, 390]) {
        await page.setViewportSize({ width, height: 820 });
        async function check(label) {
            assert.ok(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                label + " excede a tela",
            );
            if (process.env.CAPTURE)
                await page.screenshot({ path: process.env.CAPTURE + "/" + label + width + ".png" });
        }
        await page.goto(url);
        await page.getByText("Ver catálogo", { exact: true }).first().waitFor();
        await check("home");
        await page.goto(url + "motos");
        await page.getByText("Ninja 500 SE", { exact: true }).first().waitFor();
        await page.locator("#search").fill("white 500");
        await page.getByText("1 de 7 modelos").waitFor();
        await page.locator("#search").fill("");
        await page.getByText("7 de 7 modelos").waitFor();
        await check("catalog");
        await page.goto(url + "motos/kawasaki-ninja-500-se-2026");
        const gallery = page.getByRole("region", { name: "Galeria" });
        await gallery.getByRole("button", { name: "Motor", exact: true }).click();
        const photos = new Set();
        for (const color of [
            "Lime Green",
            "Metallic Yellowish Green / Ebony",
            "Lime Green / Ebony / Pearl Blizzard White",
        ]) {
            const button = page.getByRole("button", { name: color, exact: true });
            await button.click();
            const image = gallery.getByAltText(new RegExp("2026.*Motor|Ninja.*Motor")).first();
            await image.evaluate((img) => img.decode());
            const src = await image.getAttribute("src");
            assert.match(src, /engine\.webp/);
            photos.add(src);
        }
        assert.equal(photos.size, 3);
        await gallery.getByLabel("Ampliar imagem").click();
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Escape");
        await gallery.getByRole("dialog").waitFor({ state: "hidden" });
        await check("details");
        await page.getByText("Adicionar ao comparador").first().click();
        await page.waitForURL(/comparar\?moto=kawasaki/);
        await page.getByText("Adicionar motocicleta").first().click();
        await page
            .getByRole("button", { name: /R15 ABS.*2026/ })
            .first()
            .click();
        await page.waitForURL(/moto=yamaha-r15-2026/);
        await page.getByText("Cores cadastradas").waitFor();
        await page.getByText("R15 ABS", { exact: true }).first().waitFor();
        await check("compare");
        await page.goto(url + "motos/yamaha-r15-abs-2027");
        await page.getByRole("button", { name: "Midnight Black" }).click();
        await gallery.getByText("Imagem indisponível", { exact: true }).first().waitFor();
        assert.equal(await gallery.locator("img").count(), 0);
        await page.goto(url + "inexistente");
        await page.getByText("Página não encontrada").waitFor();
        console.log("OK", width, "px");
    }
    assert.deepEqual(errors, []);
} finally {
    await browser?.close();
    await server.close();
}

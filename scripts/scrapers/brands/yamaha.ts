
import { chromium } from "playwright";
import type { ScrapedMotorcycle } from "../core/types";

export async function scrapeYamaha(
    url: string,
    verbose = true
): Promise<ScrapedMotorcycle> {

    const start = Date.now();

    const browser = await chromium.launch({
        headless: false,
        args: [
            "--window-size=500,350",
            "--window-position=-100,900",
        ],
    });

    try {
        const page = await browser.newPage({
            viewport: null,
        });

        page.setDefaultTimeout(20000);

        if (verbose) console.log("Abrindo site da Yamaha...");

        await page.goto(url, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
        });

        if (/access denied/i.test(await page.title())) {
            throw new Error("Acesso negado pela Yamaha.");
        }

        // Fecha o aviso inicial.
        const acceptButton = page.getByRole("button", {
            name: "Aceitar",
            exact: true,
        }).first();

        const hasNotice = await acceptButton
            .waitFor({
                state: "visible",
                timeout: 10000,
            })
            .then(() => true)
            .catch(() => false);

        if (hasNotice) {
            await acceptButton.click();

            await acceptButton.waitFor({
                state: "hidden",
            });

            if (verbose) console.log("Aviso da Yamaha fechado!");
        }

        const title = await page.title();

        if (verbose) console.log("Página:", title);

        // ==========================================
        // FABRICANTE E MODELO
        // ==========================================

        const brand = "Yamaha";

        const model = (
            await page
                .locator("span.font-black.text-xl")
                .first()
                .innerText()
        ).trim();

        // ==========================================
        // PREÇO E FRETE
        // ==========================================

        const priceLocator = page
            .locator("span.font-black.text-2xl")
            .first();

        const priceText = await priceLocator.innerText();

        const priceMatch = priceText.match(
            /R\$\s*([\d.]+,\d{2})/i
        );

        const price = priceMatch
            ? Number(
                priceMatch[1]
                    .replace(/\./g, "")
                    .replace(",", ".")
            )
            : NaN;

        const freightText = await priceLocator
            .locator("..")
            .innerText();

        const includesFreight =
            /\+\s*R\$|sem frete/i.test(freightText)
                ? false
                : /frete incluso|frete incluído/i.test(freightText)
                    ? true
                    : null;

        // ==========================================
        // CORES
        // ==========================================

        const colors = await page
            .locator("button[aria-label][aria-pressed]")
            .evaluateAll(elements =>
                [...new Set(
                    elements
                        .map(element =>
                            element.getAttribute("aria-label")?.trim()
                        )
                        .filter(
                            (value): value is string =>
                                Boolean(value)
                        )
                )]
            );

        // ==========================================
        // ANO DO MODELO
        // ==========================================

        const structuredData = await page
            .locator('script[type="application/ld+json"]')
            .allTextContents();

        function findYear(data: unknown): number {
            if (!data || typeof data !== "object") {
                return 0;
            }

            if (Array.isArray(data)) {
                for (const item of data) {
                    const result = findYear(item);

                    if (result) return result;
                }

                return 0;
            }

            const object = data as Record<string, unknown>;

            const value = Number(object.vehicleModelDate);

            if (
                Number.isInteger(value) &&
                value >= 1900 &&
                value <= new Date().getFullYear() + 2
            ) {
                return value;
            }

            for (const child of Object.values(object)) {
                const result = findYear(child);

                if (result) return result;
            }

            return 0;
        }

        let year = 0;

        for (const text of structuredData) {
            try {
                year = findYear(JSON.parse(text));

                if (year) break;
            } catch {
                continue;
            }
        }

        // ==========================================
        // ESPECIFICAÇÕES TÉCNICAS
        // ==========================================

        const section = page
            .locator("[data-maintenance-section]")
            .first();

        await section.waitFor({
            state: "visible",
        });

        await section.getByRole("button", {
            name: "Especificações Técnicas",
            exact: true,
        }).click();

        const specs = section.locator(
            "[data-maintenance-specs]"
        );

        await specs.waitFor({
            state: "visible",
        });

        const rows = specs.locator(
            "div.flex.flex-col.sm\\:flex-row"
        );

        await rows.first().waitFor({
            state: "visible",
        });

        const categories = await specs
            .locator("button")
            .allTextContents();

        if (verbose) console.log("Categorias:", categories);

        const specifications: Record<string, string> = {};

        for (const category of categories) {
            const name = category.trim();

            if (!name) continue;

            if (verbose) console.log("Extraindo:", name);

            const button = specs.getByRole("button", {
                name,
                exact: true,
            });

            const previousContent =
                await rows.allTextContents();

            const isActive = await button.evaluate(
                element =>
                    element.classList.contains("bg-neutral-500")
            );

            if (!isActive) {
                await button.click();

                await page.waitForFunction(previous => {
                    const elements = document.querySelectorAll(
                        "[data-maintenance-specs] div.flex.flex-col.sm\\:flex-row"
                    );

                    const current = Array.from(elements).map(
                        element => element.textContent ?? ""
                    );

                    return current.length > 0 &&
                        JSON.stringify(current) !==
                        JSON.stringify(previous);

                }, previousContent, {
                    timeout: 10000,
                });
            }

            const data = await rows.evaluateAll(elements =>
                elements.map(element => ({
                    name: element
                        .querySelector("p.font-semibold")
                        ?.textContent?.trim(),

                    value: element
                        .querySelector("p.font-normal")
                        ?.textContent?.trim(),
                }))
            );

            let count = 0;

            for (const row of data) {
                if (row.name && row.value) {
                    specifications[row.name] = row.value;
                    count++;
                }
            }

            if (verbose) console.log("Dados coletados:", count);
        }

        // ==========================================
        // VALIDAÇÃO
        // ==========================================

        if (!model) {
            throw new Error("Modelo não encontrado.");
        }

        if (!Number.isFinite(price) || price <= 0) {
            throw new Error("Preço inválido.");
        }

        if (!year) {
            throw new Error("Ano do modelo não encontrado.");
        }

        if (!Object.keys(specifications).length) {
            throw new Error("Especificações não encontradas.");
        }

        // ==========================================
        // RESULTADO
        // ==========================================

        const motorcycle: ScrapedMotorcycle = {
            brand,
            model,
            year,
            price,
            currency: "BRL",
            includesFreight,
            image: null,
            colors,
            specifications,
            technologies: [],
            features: [],
            source: url,
            checkedAt: new Date().toISOString(),
        };

        if (verbose) console.log("\nRESULTADO DA COLETA");

        if (verbose) console.table({
            marca: motorcycle.brand,
            modelo: motorcycle.model,
            ano: motorcycle.year,
            preco: motorcycle.price,
            freteIncluso: motorcycle.includesFreight,
            cores: motorcycle.colors.length,
            especificacoes: Object.keys(
                motorcycle.specifications
            ).length,
            tempo: `${((Date.now() - start) / 1000).toFixed(2)}s`,
        });

        return motorcycle;

    } catch (error) {
        if (verbose) console.error("Erro no scraper Yamaha:", error);
        throw error;

    } finally {
        await browser.close();
    }
}


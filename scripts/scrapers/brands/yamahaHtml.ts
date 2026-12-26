import { load } from "cheerio";
import type { ScrapedMotorcycle } from "../core/types";

function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function object(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

// Lê somente JSON. Nunca executa o JavaScript da página.
function specsFrom(data: unknown, path: string): Record<string, string> | undefined {
    if (!data || typeof data !== "object") return;
    if (object(data) && object(data.productContext)) {
        const p = data.productContext;
        if (
            (p.url === path || p.url === "https://www.yamaha-motor.com.br" + path) &&
            Array.isArray(p.additionalProperty)
        ) {
            const specs: Record<string, string> = {};
            for (const item of p.additionalProperty) {
                if (!object(item) || typeof item.name !== "string" || typeof item.value !== "string")
                    continue;
                const label = item.name.match(/^\[[^\]]+\]\s*(.+)$/)?.[1]?.trim();
                if (label && item.value.trim()) specs[label] = item.value.trim();
            }
            if (specs.Cilindrada && specs.Tipo) return specs;
        }
    }
    for (const value of Object.values(data)) {
        const specs = specsFrom(value, path);
        if (specs) return specs;
    }
}

export function parseYamahaHtml(html: string, url: string): ScrapedMotorcycle | undefined {
    const $ = load(html);
    const path = new URL(url).pathname;
    const product = $('script[type="application/ld+json"]')
        .toArray()
        .map((el) => parseJson($(el).text()))
        .filter(object)
        .find(
            (p) => p.url === url && p.vehicleModelDate && object(p.brand) && p.brand.name === "Yamaha",
        );
    if (!product || !object(product.offers) || product.offers.priceCurrency !== "BRL") return;
    const year = Number(product.vehicleModelDate);
    const price = Number(product.offers.price);
    const model = typeof product.name === "string" ? product.name.trim() : "";
    const colors = [
        ...new Set(
            $("button[aria-label][aria-pressed]")
                .toArray()
                .map((el) => $(el).attr("aria-label")?.trim() || "")
                .filter(Boolean),
        ),
    ];
    if (!model || !Number.isInteger(year) || !Number.isFinite(price) || price <= 0 || !colors.length)
        return;
    const chunks: string[] = [];
    for (const script of $("script").toArray()) {
        const text = $(script).text().trim();
        if (!text.startsWith("self.__next_f.push(")) continue;
        const data = parseJson(text.slice(text.indexOf("(") + 1, text.lastIndexOf(")")));
        if (Array.isArray(data) && data[0] === 1 && typeof data[1] === "string") chunks.push(data[1]);
    }
    for (const line of [...chunks, chunks.join("")].flatMap((chunk) => chunk.split("\n"))) {
        if (!line.includes("productContext")) continue;
        const specifications = specsFrom(parseJson(line.slice(line.indexOf(":") + 1)), path);
        if (!specifications) continue;
        const image = Array.isArray(product.image) ? product.image[0] : product.image;
        return {
            brand: "Yamaha",
            model,
            year,
            price,
            currency: "BRL",
            includesFreight: null,
            image: typeof image === "string" && image.startsWith("https://") ? image : null,
            colors,
            specifications,
            technologies: [],
            features: [],
            source: url,
            checkedAt: new Date().toISOString(),
        };
    }
}

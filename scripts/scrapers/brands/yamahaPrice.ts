import { load } from "cheerio";
import { fetchHtml } from "../core/fetchHtml";
import type { ScrapedMotorcycle } from "../core/types";

const origin = "https://www.yamaha-motor.com.br";

// O preço do JSON-LD offers é o valor da oferta, que pode incluir frete.
// Consultamos as condições comerciais oficiais do mesmo produto.
export function yamahaPriceUrl(productUrl: string): string {
    const url = new URL(productUrl);
    if (url.origin !== origin || !/^\/product\/[a-z0-9-]+$/i.test(url.pathname)) {
        throw new Error("URL de produto Yamaha inválida.");
    }
    return origin + "/receber-contato" + url.pathname;
}

function clean(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}

function identity(text: string): string {
    return clean(text).normalize("NFKC").toLowerCase();
}

export function parseYamahaSuggestedPrice(
    html: string,
    productUrl: string,
    model: string,
    year: number,
): number | null {
    const $ = load(html);
    const canonical = $('link[rel="canonical"]').attr("href");

    // Confirme o endereço e o título do mesmo produto, e o ano no texto da oferta.
    if (canonical !== yamahaPriceUrl(productUrl)) return null;
    const sameModel = $("h1,h2,h3,h4,h5,h6")
        .toArray()
        .some((el) => identity($(el).text()) === identity(model));
    if (!sameModel) return null;

    const candidates: number[] = [];
    for (const element of $("p").toArray()) {
        const text = clean($(element).text());
        const match = text.match(
            /^Modelo\s+.+?\s+modelo\s+(\d{4})\.\s*Preço Público Sugerido:\s*R\$\s*((?:\d{1,3}(?:\.\d{3})+|\d+),\d{2})\s+à vista,?\s*sem frete\b/i,
        );
        if (!match) continue;
        if (Number(match[1]) !== year) return null;
        const value = Number(match[2].replace(/\./g, "").replace(",", "."));
        if (Number.isFinite(value) && value > 0) candidates.push(value);
    }
    // Uma divergência entre dois valores explícitos também exige revisão.
    const unique = [...new Set(candidates)];
    return unique.length === 1 ? unique[0] : null;
}

export async function withYamahaSuggestedPrice(
    motorcycle: ScrapedMotorcycle,
    verbose = true,
    readHtml: (url: string) => Promise<string> = fetchHtml,
): Promise<ScrapedMotorcycle> {
    const result: ScrapedMotorcycle = {
        ...motorcycle,
        price: null,
        includesFreight: null,
        priceSource: undefined,
    };
    try {
        const priceSource = yamahaPriceUrl(motorcycle.source);
        const price = parseYamahaSuggestedPrice(
            await readHtml(priceSource),
            motorcycle.source,
            motorcycle.model,
            motorcycle.year,
        );
        if (price !== null) {
            return { ...result, price, includesFreight: false, priceSource };
        }
        if (verbose) console.warn("Preço sugerido sem frete não localizado:", motorcycle.model);
    } catch (error) {
        if (verbose)
            console.warn(
                "Não foi possível consultar o preço sugerido:",
                error instanceof Error ? error.message : String(error),
            );
    }
    return result;
}

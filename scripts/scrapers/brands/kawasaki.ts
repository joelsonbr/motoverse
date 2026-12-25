import * as cheerio from "cheerio";

import { fetchHtml } from "../core/fetchHtml";

import type {
    ScrapedMotorcycle,
    ScrapedTechnology,
    ScrapedFeature,
} from "../core/types";

const clean = (value: string) =>
    value
        .replace(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g, "")
        .replace(/\s+/g, " ")
        .trim();

export async function scrapeKawasaki(
    url: string,
    verbose = true
): Promise<ScrapedMotorcycle> {

    const html = await fetchHtml(url);
    const $ = cheerio.load(html);

    // IDENTIFICAÇÃO

    const model = clean(
        $('meta[property="og:title"]')
            .attr("content") ?? ""
    );

    const yearMatch = html.match(
        /document\.loader\.modelYear\s*=\s*["']?(\d{4})/
    );

    const year = yearMatch
        ? Number(yearMatch[1])
        : null;

    // PREÇO OFICIAL

    const priceText = clean(
        $(".stickybar__price").first().text()
    );

    const priceMatch = priceText.match(
        /R\$\s*([\d.]+)(?:\s*,\s*(\d{2}))?/i
    );

    const price = priceMatch
        ? Number(
            priceMatch[1].replace(/\./g, "") +
            "." +
            (priceMatch[2] ?? "00")
        )
        : null;

    const freightText = clean(
        $(".stickybar__price").first().parent().text()
    );

    const includesFreight =
        /\+\s*frete|sem frete/i.test(freightText)
            ? false
            : /frete incluso|frete incluído/i.test(freightText)
                ? true
                : null;

    // IMAGEM PRINCIPAL

    const image =
        $('meta[property="og:image"]')
            .attr("content") ?? null;

    // CORES OFICIAIS

    const colors = [
        ...new Set(
            $(".productsummary__color-name")
                .map((_, element) =>
                    clean($(element).text())
                )
                .get()
                .filter(Boolean)
        ),
    ];

    // ESPECIFICAÇÕES TÉCNICAS

    const specifications: Record<string, string> = {};

    $(".prodspecs__row").each((_, row) => {

        const label = clean(
            $(row).find(".prodspecs__header").text()
        );

        const value = clean(
            $(row).find(".prodspecs__data").text()
        );

        if (
            label &&
            value &&
            /[\p{L}\p{N}]/u.test(label)
        ) {
            specifications[label] = value;
        }
    });

    // TECNOLOGIAS

    const technologyMap =
        new Map<string, ScrapedTechnology>();

    $(".prodtechs__item").each((_, element) => {

        const item = $(element);

        const name = clean(
            item.find(".prodtechs__description h6")
                .text()
        );

        const description = clean(
            item.find(
                ".prodtechs__description .cmp-text"
            ).text()
        );

        const modal = item.next(".prodtechs__modal");

        const details = clean(
            modal.find(
                ".prodtechs__modalDescription .cmp-text"
            ).text()
        );

        const imagePath =
            item.find(".prodtechs__icon img")
                .attr("src");

        if (!name || !description) return;

        const key = name.toLowerCase();

        const technology: ScrapedTechnology = {
            name,
            description,
            details: details || null,
            image: imagePath
                ? new URL(imagePath, url).href
                : null,
            source: url,
        };

        const previous = technologyMap.get(key);

        if (
            !previous ||
            (technology.details?.length ?? 0) >
            (previous.details?.length ?? 0)
        ) {
            technologyMap.set(key, technology);
        }
    });

    const technologies = [
        ...technologyMap.values(),
    ];

    // RECURSOS DA MOTOCICLETA

    const featureMap =
        new Map<string, ScrapedFeature>();

    $(".prodfeats__content").each((_, element) => {

        const item = $(element);

        const name = clean(
            item.find(".prodfeats__infoContainer h6")
                .text()
        );

        const description = clean(
            item.find(
                ".prodfeats__infoContainer .cmp-text"
            ).text()
        );

        const modal = item.next(".prodfeats__modal");

        const details = clean(
            modal.find(
                ".prodfeats__modalInfoContainer .cmp-text"
            ).text()
        );

        const imagePath = item
            .find(".prodfeats__image")
            .attr("src");

        if (!name || !description) return;

        const key = name.toLowerCase();

        const feature: ScrapedFeature = {
            name,
            description,
            details: details || null,
            image: imagePath
                ? new URL(imagePath, url).href
                : null,
            source: url,
        };

        const previous = featureMap.get(key);

        if (
            !previous ||
            (feature.details?.length ?? 0) >
            (previous.details?.length ?? 0)
        ) {
            featureMap.set(key, feature);
        }
    });

    const features = [...featureMap.values()];

    // DIAGNÓSTICO

    if (verbose) console.table({
        modelo: model || "Não encontrado",
        ano: year ?? "Não encontrado",
        textoPreco: priceText || "Não encontrado",
        preco: price ?? "Não encontrado",
        cores: colors.length,
        especificacoes: Object.keys(specifications).length,
        tecnologias: technologies.length,
        recursos: features.length,
    });

    // VALIDAÇÃO

    if (!model) {
        throw new Error("Modelo não encontrado.");
    }

    if (!year) {
        throw new Error("Ano não encontrado.");
    }

    if (
        price === null ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        throw new Error(
            `Preço inválido. Texto coletado: "${priceText}"`
        );
    }

    if (Object.keys(specifications).length === 0) {
        throw new Error(
            "Especificações técnicas não encontradas."
        );
    }

    // RESULTADO FINAL

    return {
        brand: "Kawasaki",
        model: model.replace(/\s*\|\s*\d{4}\s*$/, "").trim(),
        year,
        price,
        currency: "BRL",
        includesFreight,
        image,
        colors,
        specifications,
        technologies,
        features,
        source: url,
        checkedAt: new Date().toISOString(),
    };
}

interface CollectionSelection {
    model?: string;
    sourceUrls?: readonly string[];
}

function canonicalUrl(value: string): string {
    try {
        const url = new URL(value);
        return (
            url.hostname.toLowerCase().replace(/^www\./, "") +
            url.pathname.replace(/\/+$/, "").toLowerCase()
        );
    } catch {
        return "";
    }
}

function identify(value: string): { exact?: string; product?: string } {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    const last = url.pathname.split("/").filter(Boolean).pop()?.toLowerCase() ?? "";
    if (host === "kawasakibrasil.com") {
        return { exact: "kawasaki-" + last.replace(/\.html$/, "") };
    }
    if (host === "yamaha-motor.com.br") {
        // Yamaha usa um código de produto em vez do ano no endereço.
        return { product: "yamaha-" + last.replace(/-\d{5,}$/, "") };
    }
    return {};
}

export function selectCollectionUrls(
    urls: readonly string[],
    { model, sourceUrls = [] }: CollectionSelection = {},
): string[] {
    const registered = [...new Set(urls)];
    if (!model) return registered;

    const slug = model.trim().toLowerCase();
    const exact = registered.filter((url) => identify(url).exact === slug);
    if (exact.length) return exact;

    // Uma fonte já vinculada ao registro deve estar na lista oficial configurada.
    const known = new Set(sourceUrls.map(canonicalUrl).filter(Boolean));
    const sources = registered.filter((url) => known.has(canonicalUrl(url)));
    if (sources.length === 1) return sources;

    const withoutYear = slug.replace(/-\d{4}$/, "");
    const products = registered.filter((url) => identify(url).product === withoutYear);
    if (products.length === 1) return products;

    throw new Error(
        "Não foi possível localizar uma URL única para " +
            model +
            ". Confira as URLs cadastradas nos scrapers. Nenhum outro modelo será coletado.",
    );
}

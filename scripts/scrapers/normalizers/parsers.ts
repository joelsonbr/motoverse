
export function parseText(
    value?: string | null
): string | null {
    return value?.trim() || null;
}

export function parseNumber(
    value?: string | null
): number | null {

    if (!value) return null;

    const match = value.match(/-?\d+(?:[.,]\d+)?/);

    if (!match) return null;

    const number = Number(match[0].replace(",", "."));

    return Number.isFinite(number) ? number : null;
}

export function parseInteger(
    value?: string | null
): number | null {

    if (!value) return null;

    const match = value.match(
        /-?\d{1,3}(?:[.,]\d{3})+|-?\d+/
    );

    if (!match) return null;

    const number = Number(
        match[0].replace(/[.,]/g, "")
    );

    return Number.isSafeInteger(number) ? number : null;
}

export function parseRpm(
    value?: string | null
): number | null {

    if (!value) return null;

    const match = value.match(/([\d.,]+)\s*rpm/i);

    return match ? parseInteger(match[1]) : null;
}

export function parseDimensions(
    value?: string | null
) {

    const parts = value?.split(/[x×]/i) ?? [];

    return {
        length: parseInteger(parts[0]),
        width: parseInteger(parts[1]),
        height: parseInteger(parts[2]),
    };
}

export function parseBoreStroke(
    value?: string | null
) {

    const parts = value?.split(/[x×]/i) ?? [];

    return {
        bore: parseNumber(parts[0]),
        stroke: parseNumber(parts[1]),
    };
}

export function parseCylinders(
    value?: string | null
): number | null {

    if (!value) return null;

    if (/monocil[ií]ndrico/i.test(value)) return 1;
    if (/bic[ií]l[ií]ndrico/i.test(value)) return 2;
    if (/tric[ií]l[ií]ndrico/i.test(value)) return 3;
    if (/tetrac[ií]l[ií]ndrico/i.test(value)) return 4;

    const match = value.match(/(\d+)\s*cilindros?/i);

    return match ? Number(match[1]) : null;
}

export function parseCooling(
    value?: string | null
): string | null {

    if (!value) return null;

    if (/l[ií]quida|l[ií]quido/i.test(value)) {
        return "Líquida";
    }

    if (/a ar\b/i.test(value)) return "Ar";

    if (/a [oó]leo/i.test(value)) return "Óleo";

    return null;
}

export function createSlug(value: string): string {

    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

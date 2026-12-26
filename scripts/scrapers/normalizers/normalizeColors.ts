import type { ColorVariant } from "../../../src/types/motorcycle";

const colorHex: Record<string, string> = {
    limeGreen: "#69BE28",
    ebony: "#18181B",
    pearlBlizzardWhite: "#FFFFFF",
    metallicYellowishGreen: "#B5C936",
    racingBlue: "#2563EB",
    cinzaStone: "#797C80",
    midnightBlack: "#17171A",
    metallicMatteGraphenesteelGray: "#575D60",
    metallicSparkBlack: "#19191C",
    pearlRoboticWhite: "#F5F5F2",
    metallicMatteCarbonGray: "#45494D",
    flatEbony: "#242426",
};

function toCamelCase(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .split(/[^a-z0-9]+/)
        .filter(Boolean)
        .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
        .join("");
}

export function normalizeColors(colors: string[]): ColorVariant[] {
    const variants = new Map<string, ColorVariant>();

    for (const name of colors) {
        if (typeof name !== "string") continue;
        const parts = name.split(/[/,|]/).map(toCamelCase).filter(Boolean);
        const id = parts.join("-");
        if (!id) continue;

        variants.set(id, {
            id,
            name: name.trim(),
            hex: parts.map((part) => colorHex[part]).filter(Boolean),
            images: [],
        });
    }

    return [...variants.values()];
}

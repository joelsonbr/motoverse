import type { ComparisonField, ComparisonSection, ComparisonValue } from "../types/comparison";

export const comparisonSections: ComparisonSection[] = [
    {
        title: "Informações gerais",
        fields: [
            {
                label: "Fabricante",
                direction: "neutral",
                getValue: (m) => m.brand,
            },
            {
                label: "Ano",
                direction: "neutral",
                getValue: (m) => m.year,
            },
            {
                label: "Categoria",
                direction: "neutral",
                getValue: (m) => m.category,
            },
            {
                label: "Cores cadastradas",
                direction: "neutral",
                getValue: (m) =>
                    m.colorVariants?.map((v) => v.name).join(" · ") || m.colors?.join(" · ") || null,
            },
            {
                label: "Preço de referência",
                unit: "BRL",
                direction: "lower",
                getValue: (m) => m.price,
            },
        ],
    },
    {
        title: "Motor e desempenho",
        fields: [
            {
                label: "Cilindrada",
                unit: "cc",
                direction: "higher",
                getValue: (m) => m.engine.displacement,
            },
            {
                label: "Potência",
                unit: "cv",
                direction: "higher",
                getValue: (m) => m.engine.power,
            },
            {
                label: "Torque",
                unit: "kgfm",
                direction: "higher",
                getValue: (m) => m.engine.torque,
            },
            {
                label: "Cilindros",
                direction: "neutral",
                getValue: (m) => m.engine.cylinders,
            },
            {
                label: "Válvulas",
                direction: "neutral",
                getValue: (m) => m.engine.valves,
            },
            {
                label: "Refrigeração",
                direction: "neutral",
                getValue: (m) => m.engine.cooling,
            },
            {
                label: "Transmissão",
                unit: "marchas",
                direction: "neutral",
                getValue: (m) => m.engine.transmission,
            },
            {
                label: "Relação peso/potência",
                unit: "kg/cv",
                direction: "lower",
                getValue: (m) => {
                    const weight = m.dimensions.weight;
                    const power = m.engine.power;

                    if (!weight || !power) return null;

                    return Number((weight / power).toFixed(2));
                },
            },
        ],
    },
    {
        title: "Dimensões e capacidades",
        fields: [
            {
                label: "Peso",
                unit: "kg",
                direction: "lower",
                getValue: (m) => m.dimensions.weight,
            },
            {
                label: "Altura do banco",
                unit: "mm",
                direction: "neutral",
                getValue: (m) => m.dimensions.seatHeight,
            },
            {
                label: "Tanque",
                unit: "L",
                direction: "higher",
                getValue: (m) => m.dimensions.fuelCapacity,
            },
            {
                label: "Comprimento",
                unit: "mm",
                direction: "neutral",
                getValue: (m) => m.dimensions.length,
            },
            {
                label: "Largura",
                unit: "mm",
                direction: "neutral",
                getValue: (m) => m.dimensions.width,
            },
            {
                label: "Altura",
                unit: "mm",
                direction: "neutral",
                getValue: (m) => m.dimensions.height,
            },
        ],
    },
    {
        title: "Freios",
        fields: [
            {
                label: "Freio dianteiro",
                direction: "neutral",
                getValue: (m) => m.brakes.front,
            },
            {
                label: "Freio traseiro",
                direction: "neutral",
                getValue: (m) => m.brakes.rear,
            },
            {
                label: "ABS",
                direction: "neutral",
                getValue: (m) => m.brakes.abs,
            },
        ],
    },
    {
        title: "Suspensão",
        fields: [
            {
                label: "Dianteira",
                direction: "neutral",
                getValue: (m) => m.suspension.front,
            },
            {
                label: "Traseira",
                direction: "neutral",
                getValue: (m) => m.suspension.rear,
            },
        ],
    },
    {
        title: "Pneus",
        fields: [
            {
                label: "Dianteiro",
                direction: "neutral",
                getValue: (m) => m.tires.front,
            },
            {
                label: "Traseiro",
                direction: "neutral",
                getValue: (m) => m.tires.rear,
            },
        ],
    },
];

export function formatComparisonValue(value: ComparisonValue, unit?: string): string {
    if (value === null || value === "") {
        return "Não informado";
    }

    if (typeof value === "boolean") {
        return value ? "Sim" : "Não";
    }

    if (typeof value === "number") {
        if (unit === "BRL") {
            return new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
            }).format(value);
        }

        const formatted = value.toLocaleString("pt-BR");

        return unit ? `${formatted} ${unit}` : formatted;
    }

    return value;
}

export function getHighlightedValue(field: ComparisonField, values: ComparisonValue[]): number | null {
    if (field.direction === "neutral") {
        return null;
    }

    const numbers = values.filter(
        (value): value is number => typeof value === "number" && Number.isFinite(value),
    );

    // Não destacar quando não houver valores diferentes.
    if (new Set(numbers).size < 2) {
        return null;
    }

    return field.direction === "higher" ? Math.max(...numbers) : Math.min(...numbers);
}

export function hasDifferences(values: ComparisonValue[]): boolean {
    return new Set(values).size > 1;
}

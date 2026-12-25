import { Link } from "react-router-dom";
import {
    GitCompare,
    Gauge,
    Zap,
    Weight,
    Layers,
} from "lucide-react";

import type { Motorcycle } from "../../../types/motorcycle";

interface MotorcycleOverviewProps {
    motorcycle: Motorcycle;
    selectedColorId?: string;
    onSelectColor: (id: string) => void;
}

function getColorBackground(hex: string[]): string {
    const colors = hex.filter(
        color => /^#[0-9a-f]{6}$/i.test(color)
    );

    if (colors.length === 0) return "#52525B";
    if (colors.length === 1) return colors[0];

    return `conic-gradient(${colors
        .map(
            (color, index) =>
                `${color} ${(index * 100) / colors.length}% ${((index + 1) * 100) / colors.length}%`
        )
        .join(", ")})`;
}

export default function MotorcycleOverview({
    motorcycle,
    selectedColorId,
    onSelectColor,
}: MotorcycleOverviewProps) {

    const price = motorcycle.price === null
        ? "Sob consulta"
        : new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
        }).format(motorcycle.price);

    const accent = motorcycle.theme?.primary || "#ef4444";

    const colorVariants = motorcycle.colorVariants ?? [];

    const highlights = [
        {
            label: "Cilindrada",
            value: motorcycle.engine.displacement === null
                ? "—"
                : `${motorcycle.engine.displacement} cc`,
            icon: Gauge,
        },
        {
            label: "Potência",
            value: motorcycle.engine.power === null
                ? "—"
                : `${motorcycle.engine.power} cv`,
            icon: Zap,
        },
        {
            label: "Cilindros",
            value: motorcycle.engine.cylinders ?? "—",
            icon: Layers,
        },
        {
            label: "Peso",
            value: motorcycle.dimensions.weight === null
                ? "—"
                : `${motorcycle.dimensions.weight} kg`,
            icon: Weight,
        },
    ];

    return (
        <div className="flex flex-col">

            <span
                style={{ color: accent }}
                className="font-mono text-xs uppercase tracking-widest"
            >
                {motorcycle.brand} / {motorcycle.year}
            </span>

            <h1 className="mt-4 text-4xl tracking-tight md:text-5xl">
                {motorcycle.model}
            </h1>

            <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-md border border-border bg-surface px-3 py-1 font-mono text-xs uppercase">
                    {motorcycle.category}
                </span>

                <span className="rounded-md border border-border bg-surface px-3 py-1 font-mono text-xs">
                    {motorcycle.year}
                </span>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-muted md:text-base">
                {motorcycle.description ||
                    "Descrição detalhada em breve."}
            </p>

            {/* Indicadores */}
            <div className="my-8 grid grid-cols-2 gap-3">
                {highlights.map(item => (
                    <div
                        key={item.label}
                        className="rounded-xl border border-border bg-surface p-4"
                    >
                        <item.icon
                            size={20}
                            style={{ color: accent }}
                            className="mb-3"
                        />

                        <p className="font-heading text-xl font-bold">
                            {item.value}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                            {item.label}
                        </p>
                    </div>
                ))}
            </div>

            {/* Seletor dinâmico de cores */}
            {colorVariants.length > 0 && (
                <div className="mb-6">
                    <p className="mb-3 text-xs uppercase tracking-wider text-muted">
                        Cores disponíveis ({colorVariants.length})
                    </p>

                    <div className="flex flex-wrap gap-2">

                        {colorVariants.map(color => {
                            const isSelected =
                                selectedColorId === color.id;

                            return (
                                <button
                                    key={color.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => onSelectColor(color.id)}
                                    className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left text-xs transition-all ${
                                        isSelected
                                            ? "border-primary bg-primary/10"
                                            : "border-border bg-surface hover:border-primary"
                                    }`}
                                >
                                    <span
                                        style={{
                                            background: getColorBackground(
                                                color.hex ?? []
                                            ),
                                        }}
                                        className="h-7 w-7 shrink-0 rounded-full border border-white/20"
                                    />

                                    <span>{color.name}</span>
                                </button>
                            );
                        })}

                    </div>
                </div>
            )}

            {/* Cores legadas */}
            {colorVariants.length === 0 &&
                motorcycle.colors?.length > 0 && (
                    <div className="mb-6">
                        <p className="mb-3 text-xs uppercase tracking-wider text-muted">
                            Cores disponíveis
                        </p>

                        <div className="flex flex-wrap gap-2">
                            {motorcycle.colors.map(color => (
                                <span
                                    key={color}
                                    className="rounded-lg border border-border px-3 py-2 text-xs"
                                >
                                    {color}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

            {/* Preço */}
            <div className="mt-auto border-t border-border pt-6">
                <p className="text-xs text-muted">
                    Preço de referência
                </p>

                <p className="mt-2 font-heading text-3xl font-bold md:text-4xl">
                    {price}
                </p>

                <p className="mt-2 text-xs text-muted">
                    Valores podem variar conforme região e concessionária.
                </p>

                <Link
                    to={`/comparar?moto=${encodeURIComponent(motorcycle.slug)}`}
                    className="mt-6 flex items-center justify-center gap-3 rounded-xl bg-primary px-6 py-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                >
                    <GitCompare size={20} />
                    Adicionar ao comparador
                </Link>
            </div>

        </div>
    );
}
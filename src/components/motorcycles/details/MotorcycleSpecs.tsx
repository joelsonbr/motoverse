import {
    Gauge,
    Ruler,
    ShieldCheck,
    Settings2,
    Circle,
    ChevronDown,
} from "lucide-react";

import type { Motorcycle } from "../../../types/motorcycle";

interface MotorcycleSpecsProps {
    motorcycle: Motorcycle;
}

function formatValue(
    value: number | string | null | undefined,
    unit = ""
): string {
    if (value === null || value === undefined || value === "") {
        return "Não informado";
    }

    return unit ? `${value} ${unit}` : String(value);
}

export default function MotorcycleSpecs({
    motorcycle,
}: MotorcycleSpecsProps) {

    const {
        engine,
        dimensions,
        brakes,
        suspension,
        tires,
    } = motorcycle;

    const sections = [
        {
            title: "Motor e transmissão",
            icon: Gauge,
            items: [
                ["Cilindrada", formatValue(engine.displacement, "cc")],
                ["Cilindros", formatValue(engine.cylinders)],
                ["Válvulas", formatValue(engine.valves)],
                ["Potência", formatValue(engine.power, "cv")],
                ["Torque", formatValue(engine.torque, "kgfm")],
                ["Refrigeração", formatValue(engine.cooling)],
                ["Transmissão", formatValue(engine.transmission, "marchas")],
            ],
        },
        {
            title: "Dimensões e capacidades",
            icon: Ruler,
            items: [
                ["Peso", formatValue(dimensions.weight, "kg")],
                ["Altura do banco", formatValue(dimensions.seatHeight, "mm")],
                ["Capacidade do tanque", formatValue(dimensions.fuelCapacity, "L")],
                ["Comprimento", formatValue(dimensions.length, "mm")],
                ["Largura", formatValue(dimensions.width, "mm")],
                ["Altura", formatValue(dimensions.height, "mm")],
            ],
        },
        {
            title: "Sistema de freios",
            icon: ShieldCheck,
            items: [
                ["Freio dianteiro", formatValue(brakes.front)],
                ["Freio traseiro", formatValue(brakes.rear)],
                ["ABS", brakes.abs ? "Sim" : "Não"],
            ],
        },
        {
            title: "Suspensão",
            icon: Settings2,
            items: [
                ["Dianteira", formatValue(suspension.front)],
                ["Traseira", formatValue(suspension.rear)],
            ],
        },
        {
            title: "Pneus",
            icon: Circle,
            items: [
                ["Pneu dianteiro", formatValue(tires.front)],
                ["Pneu traseiro", formatValue(tires.rear)],
            ],
        },
    ];

    return (
        <section className="py-16">

            <div className="mb-8">
                <span className="font-mono text-xs uppercase tracking-widest text-primary">
                    Technical Specifications
                </span>

                <h2 className="mt-3 text-3xl md:text-4xl">
                    Ficha técnica.
                </h2>

                <p className="mt-3 text-sm text-muted">
                    Conheça os detalhes técnicos da {motorcycle.model}.
                </p>
            </div>

            <div className="space-y-4">
                {sections.map((section, index) => (
                    <details
                        key={section.title}
                        open={index === 0}
                        className="group overflow-hidden rounded-xl border border-border bg-surface"
                    >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition-colors hover:bg-white/5 [&::-webkit-details-marker]:hidden">
                            <div className="flex items-center gap-4">
                                <section.icon
                                    size={22}
                                    className="text-primary"
                                />

                                <h3 className="text-base">
                                    {section.title}
                                </h3>
                            </div>

                            <ChevronDown
                                size={20}
                                className="shrink-0 text-muted transition-transform group-open:rotate-180"
                            />
                        </summary>

                        <dl className="border-t border-border">
                            {section.items.map(([label, value]) => (
                                <div
                                    key={label}
                                    className="grid grid-cols-2 gap-4 border-b border-border px-5 py-4 text-sm last:border-b-0 even:bg-background/30"
                                >
                                    <dt className="text-muted">
                                        {label}
                                    </dt>

                                    <dd className="break-words text-right font-medium">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </details>
                ))}
            </div>

        </section>
    );
}
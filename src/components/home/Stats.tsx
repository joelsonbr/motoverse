import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Bike, Factory, Gauge, Layers } from "lucide-react";

import { getMotorcycles } from "../../services/motorcycleService";
import type { Motorcycle } from "../../types/motorcycle";

export default function Stats() {
    const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        async function loadStats() {
            try {
                const data = await getMotorcycles();
                setMotorcycles(data);
            } catch (error) {
                console.error(error);
                setError(true);
            } finally {
                setLoading(false);
            }
        }

        loadStats();
    }, []);

    // Cálculo dos indicadores
    const totalMotorcycles = motorcycles.length;

    const totalBrands = new Set(
        motorcycles.map((motorcycle) => motorcycle.brand)
    ).size;

    const maxDisplacement = motorcycles.reduce(
        (max, motorcycle) =>
            Math.max(max, motorcycle.engine.displacement ?? 0),
        0
    );

    const maxCylinders = motorcycles.reduce(
        (max, motorcycle) =>
            Math.max(max, motorcycle.engine.cylinders ?? 0),
        0
    );

    const stats = [
        {
            label: "Motocicletas",
            value: String(totalMotorcycles).padStart(2, "0"),
            description: "Modelos cadastrados",
            icon: Bike,
        },
        {
            label: "Fabricantes",
            value: String(totalBrands).padStart(2, "0"),
            description: "Marcas no catálogo",
            icon: Factory,
        },
        {
            label: "Cilindrada",
            value: maxDisplacement ? `${maxDisplacement} cc` : "—",
            description: "Maior cilindrada",
            icon: Gauge,
        },
        {
            label: "Cilindros",
            value: maxCylinders
                ? String(maxCylinders).padStart(2, "0")
                : "—",
            description: "Máximo de cilindros",
            icon: Layers,
        },
    ];

    return (
        <section className="border-y border-border bg-surface/30 py-12">
            <div className="container-page">

                <div className="mb-8 flex items-center gap-3">
                    <span className="h-px w-8 bg-primary" />

                    <span className="font-mono text-xs uppercase tracking-widest text-primary">
                        MotoVerse / Em números
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {stats.map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 15 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{
                                duration: 0.4,
                                delay: index * 0.1,
                            }}
                            className="group rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/50 md:p-6"
                        >
                            <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <stat.icon size={22} strokeWidth={1.5} />
                            </div>

                            <p className="font-heading text-3xl font-bold tracking-tight md:text-4xl">
                                {loading || error ? "—" : stat.value}
                            </p>

                            <h3 className="mt-2 text-sm font-semibold">
                                {stat.label}
                            </h3>

                            <p className="mt-1 text-xs text-muted">
                                {stat.description}
                            </p>
                        </motion.div>
                    ))}
                </div>

                {error && (
                    <p role="alert" className="mt-4 text-sm text-muted">
                        Indicadores temporariamente indisponíveis.
                    </p>
                )}

            </div>
        </section>
    );
}
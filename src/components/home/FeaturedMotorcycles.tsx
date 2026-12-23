import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
    ArrowUpRight,
    LoaderCircle,
    AlertCircle,
    Bike,
} from "lucide-react";

import MotorcycleCard from "../motorcycles/MotorcycleCard";
import { getFeaturedMotorcycles } from "../../services/motorcycleService";
import type { Motorcycle } from "../../types/motorcycle";

export default function FeaturedMotorcycles() {
    const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadMotorcycles() {
            try {
                const data = await getFeaturedMotorcycles();
                setMotorcycles(data);
            } catch (error) {
                console.error(error);
                setError("Não foi possível carregar as motocicletas.");
            } finally {
                setLoading(false);
            }
        }

        loadMotorcycles();
    }, []);

    return (
        <section className="border-t border-border bg-background py-20 md:py-28">
            <div className="container-page">

                {/* Cabeçalho da seção */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
                >
                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="h-px w-8 bg-primary" />

                            <span className="font-mono text-xs uppercase tracking-widest text-primary">
                                MotoVerse / Featured Collection
                            </span>
                        </div>

                        <h2 className="text-4xl tracking-tight md:text-5xl lg:text-6xl">
                            Motocicletas em{" "}
                            <span className="text-primary">
                                destaque.
                            </span>
                        </h2>

                        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted md:text-base">
                            Explore máquinas que combinam tecnologia,
                            desempenho e personalidade. Encontre a
                            motocicleta que representa seu estilo.
                        </p>
                    </div>

                    <Link
                        to="/motos"
                        className="group flex w-fit items-center gap-3 rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
                    >
                        Ver catálogo completo

                        <ArrowUpRight
                            size={18}
                            className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                        />
                    </Link>
                </motion.div>

                {/* Carregamento */}
                {loading && (
                    <div
                        role="status"
                        className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface"
                    >
                        <LoaderCircle
                            size={32}
                            className="animate-spin text-primary"
                        />

                        <p className="text-sm text-muted">
                            Carregando motocicletas...
                        </p>
                    </div>
                )}

                {/* Erro */}
                {!loading && error && (
                    <div
                        role="alert"
                        className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-6"
                    >
                        <AlertCircle
                            size={32}
                            className="text-primary"
                        />

                        <p className="text-center text-muted">
                            {error}
                        </p>
                    </div>
                )}

                {/* Nenhuma motocicleta encontrada */}
                {!loading && !error && motorcycles.length === 0 && (
                    <div className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface">
                        <Bike
                            size={48}
                            strokeWidth={1}
                            className="text-muted"
                        />

                        <p className="text-sm text-muted">
                            Nenhuma motocicleta em destaque.
                        </p>
                    </div>
                )}

                {/* Cards das motocicletas */}
                {!loading && !error && motorcycles.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {motorcycles.map((motorcycle) => (
                            <MotorcycleCard
                                key={motorcycle.slug}
                                motorcycle={motorcycle}
                            />
                        ))}
                    </div>
                )}

                {/* Rodapé da seção */}
                {!loading && !error && motorcycles.length > 0 && (
                    <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
                        <span className="font-mono text-xs uppercase tracking-wider text-muted">
                            Featured Collection
                        </span>

                        <span className="font-mono text-xs text-muted">
                            {String(motorcycles.length).padStart(2, "0")}{" "}
                            modelos
                        </span>
                    </div>
                )}

            </div>
        </section>
    );
}
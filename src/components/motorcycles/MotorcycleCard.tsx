
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    Gauge,
    Layers,
    Weight,
    Bike,
} from "lucide-react";

import type { Motorcycle } from "../../types/motorcycle";

interface MotorcycleCardProps {
    motorcycle: Motorcycle;
}

export default function MotorcycleCard({
    motorcycle,
}: MotorcycleCardProps) {

    const price = motorcycle.price === null
        ? "Sob consulta"
        : new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
            maximumFractionDigits: 0,
        }).format(motorcycle.price);

    const specifications = [
        {
            label: "Motor",
            value: motorcycle.engine.displacement !== null
                ? `${motorcycle.engine.displacement} cc`
                : "—",
            icon: Gauge,
        },
        {
            label: "Cilindros",
            value: motorcycle.engine.cylinders ?? "—",
            icon: Layers,
        },
        {
            label: "Peso",
            value: motorcycle.dimensions.weight !== null
                ? `${motorcycle.dimensions.weight} kg`
                : "—",
            icon: Weight,
        },
    ];

    return (
        <motion.article
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-primary/50"
        >

            {/* Imagem da motocicleta */}
            <div className="relative aspect-video overflow-hidden bg-background">

                {motorcycle.images?.[0] ? (
                    <img
                        src={motorcycle.images[0]}
                        alt={`${motorcycle.brand} ${motorcycle.model}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-muted">
                        <Bike size={64} strokeWidth={1} />

                        <span className="text-xs">
                            Imagem indisponível
                        </span>
                    </div>
                )}

                <div className="absolute left-4 top-4 rounded-md border border-white/10 bg-background/80 px-3 py-2 backdrop-blur-md">
                    <span className="font-mono text-xs uppercase tracking-wider">
                        {motorcycle.category} / {motorcycle.year}
                    </span>
                </div>

            </div>

            {/* Conteúdo do card */}
            <div className="flex flex-1 flex-col p-5 sm:p-6">

                <span className="font-mono text-xs uppercase tracking-widest text-primary">
                    {motorcycle.brand}
                </span>

                <h2 className="mt-2 text-2xl tracking-tight">
                    {motorcycle.model}
                </h2>

                {/* Especificações */}
                <div className="my-6 grid grid-cols-3 gap-2">

                    {specifications.map((spec) => (
                        <div
                            key={spec.label}
                            className="rounded-lg border border-border bg-background p-3"
                        >
                            <spec.icon
                                size={18}
                                className="mb-3 text-primary"
                            />

                            <p className="font-mono text-sm font-medium">
                                {spec.value}
                            </p>

                            <p className="mt-1 text-xs text-muted">
                                {spec.label}
                            </p>
                        </div>
                    ))}

                </div>

                {/* Preço e botão */}
                <div className="mt-auto border-t border-border pt-5">

                    <p className="text-xs text-muted">
                        Preço de referência
                    </p>

                    <p className="mt-1 font-heading text-2xl font-bold">
                        {price}
                    </p>

                    <Link
                        to={`/motos/${motorcycle.slug}`}
                        className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                    >
                        Conhecer motocicleta

                        <ArrowUpRight size={18} />
                    </Link>

                </div>

            </div>

        </motion.article>
    );
}

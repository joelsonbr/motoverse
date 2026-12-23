import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Plus,
    X,
    Search,
    Bike,
    ArrowUpRight,
} from "lucide-react";

import type { Motorcycle } from "../../types/motorcycle";

interface CompareSelectorProps {
    motorcycles: Motorcycle[];
    selected: Motorcycle[];
    onAdd: (slug: string) => void;
    onRemove: (slug: string) => void;
}

const MAX_MOTORCYCLES = 3;

export default function CompareSelector({
    motorcycles,
    selected,
    onAdd,
    onRemove,
}: CompareSelectorProps) {

    const [search, setSearch] = useState("");
    const [expanded, setExpanded] = useState(false);

    const available = motorcycles.filter((motorcycle) => {
        const name =
            `${motorcycle.brand} ${motorcycle.model}`
                .toLowerCase();

        return (
            !selected.some(
                (item) => item.slug === motorcycle.slug
            ) &&
            name.includes(search.trim().toLowerCase())
        );
    });

    return (
        <section>

            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl">
                    Motocicletas selecionadas
                </h2>

                <span className="font-mono text-xs text-muted">
                    {selected.length} / {MAX_MOTORCYCLES}
                </span>
            </div>

            {/* Motocicletas selecionadas */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {selected.map((motorcycle) => (
                    <article
                        key={motorcycle.slug}
                        className="relative overflow-hidden rounded-2xl border border-border bg-surface"
                    >

                        <div className="relative aspect-video bg-background">
                            {motorcycle.images?.[0] ? (
                                <img
                                    src={motorcycle.images[0]}
                                    alt={motorcycle.model}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-muted">
                                    <Bike size={48} />
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => onRemove(motorcycle.slug)}
                                aria-label={`Remover ${motorcycle.model}`}
                                className="absolute right-3 top-3 rounded-lg bg-black/70 p-2 text-white transition-colors hover:bg-primary"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5">
                            <span className="font-mono text-xs uppercase tracking-wider text-primary">
                                {motorcycle.brand} / {motorcycle.year}
                            </span>

                            <h3 className="mt-2 text-xl">
                                {motorcycle.model}
                            </h3>

                            <Link
                                to={`/motos/${motorcycle.slug}`}
                                className="mt-4 flex items-center gap-2 text-xs text-muted hover:text-primary"
                            >
                                Ver motocicleta
                                <ArrowUpRight size={14} />
                            </Link>
                        </div>

                    </article>
                ))}

                {/* Espaços disponíveis */}
                {Array.from({
                    length: MAX_MOTORCYCLES - selected.length,
                }).map((_, index) => (
                    <button
                        key={`empty-${index}`}
                        type="button"
                        onClick={() => setExpanded(true)}
                        className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-surface/40 p-6 text-muted transition-colors hover:border-primary hover:text-primary"
                    >
                        <div className="rounded-full border border-border p-4">
                            <Plus size={28} />
                        </div>

                        <span className="text-sm font-medium">
                            Adicionar motocicleta
                        </span>
                    </button>
                ))}

            </div>

            {/* Seletor */}
            {expanded && selected.length < MAX_MOTORCYCLES && (
                <div className="mt-6 rounded-2xl border border-border bg-surface p-5 md:p-6">

                    <div className="mb-5 flex items-center justify-between">
                        <h3 className="text-lg">
                            Escolher motocicleta
                        </h3>

                        <button
                            type="button"
                            onClick={() => setExpanded(false)}
                            aria-label="Fechar seletor"
                            className="rounded-lg p-2 text-muted hover:bg-background hover:text-text"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="relative mb-5">
                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                        />

                        <input
                            type="search"
                            aria-label="Pesquisar motocicleta"
                            placeholder="Pesquisar por marca ou modelo..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
                        />
                    </div>

                    <div className="max-h-96 space-y-3 overflow-y-auto">

                        {available.map((motorcycle) => (
                            <button
                                key={motorcycle.slug}
                                type="button"
                                onClick={() => {
                                    onAdd(motorcycle.slug);
                                    setSearch("");
                                    setExpanded(false);
                                }}
                                className="flex w-full items-center gap-4 rounded-xl border border-border bg-background p-3 text-left transition-colors hover:border-primary"
                            >
                                <div className="flex aspect-video w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface">

                                    {motorcycle.images?.[0] ? (
                                        <img
                                            src={motorcycle.images[0]}
                                            alt={motorcycle.model}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <Bike
                                            size={24}
                                            className="text-muted"
                                        />
                                    )}

                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-xs text-primary">
                                        {motorcycle.brand}
                                    </p>

                                    <p className="mt-1 text-sm font-semibold">
                                        {motorcycle.model}
                                    </p>

                                    <p className="mt-1 text-xs text-muted">
                                        {motorcycle.year}
                                    </p>
                                </div>

                                <Plus
                                    size={20}
                                    className="shrink-0 text-primary"
                                />
                            </button>
                        ))}

                        {available.length === 0 && (
                            <p className="py-8 text-center text-sm text-muted">
                                Nenhuma motocicleta disponível.
                            </p>
                        )}

                    </div>

                </div>
            )}

        </section>
    );
}
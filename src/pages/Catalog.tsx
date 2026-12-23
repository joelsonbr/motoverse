import { useEffect, useMemo, useState } from "react";
import {
    Bike,
    LoaderCircle,
    AlertCircle,
    SearchX,
} from "lucide-react";

import { getMotorcycles } from "../services/motorcycleService";

import MotorcycleCard from "../components/motorcycles/MotorcycleCard";
import CatalogFilters from "../components/motorcycles/CatalogFilters";

import type { Motorcycle } from "../types/motorcycle";
import {
    defaultFilters,
    type CatalogFilter,
} from "../types/catalog";

import { filterMotorcycles } from "../utils/filterMotorcycles";

export default function Catalog() {
    const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
    const [filters, setFilters] = useState<CatalogFilter>(defaultFilters);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadMotorcycles() {
            try {
                const data = await getMotorcycles();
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

    const brands = useMemo(() => {
        return [...new Set(
            motorcycles.map((motorcycle) => motorcycle.brand)
        )].sort();
    }, [motorcycles]);

    const filteredMotorcycles = useMemo(() => {
        return filterMotorcycles(motorcycles, filters);
    }, [motorcycles, filters]);

    return (
        <section className="container-page py-12 md:py-20">

            {/* Cabeçalho */}
            <div className="mb-12 border-b border-border pb-10">
                <div className="mb-4 flex items-center gap-3">
                    <span className="h-px w-8 bg-primary" />

                    <span className="font-mono text-xs uppercase tracking-widest text-primary">
                        MotoVerse / Collection
                    </span>
                </div>

                <h1 className="text-4xl tracking-tight md:text-6xl">
                    Catálogo de{" "}
                    <span className="text-primary">
                        motocicletas.
                    </span>
                </h1>

                <p className="mt-4 max-w-xl leading-relaxed text-muted">
                    Explore modelos, compare especificações e encontre
                    a máquina ideal para seu próximo destino.
                </p>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">

                {/* Barra lateral */}
                <div className="lg:sticky lg:top-24">
                    <CatalogFilters
                        filters={filters}
                        brands={brands}
                        onChange={setFilters}
                    />
                </div>

                {/* Resultados */}
                <div className="min-w-0">

                    <div className="mb-6 flex items-center justify-between border-b border-border pb-5">
                        <div className="flex items-center gap-3">
                            <Bike
                                size={22}
                                className="text-primary"
                            />

                            <h2 className="text-lg">
                                Resultados
                            </h2>
                        </div>

                        {!loading && !error && (
                            <span className="font-mono text-xs text-muted">
                                {filteredMotorcycles.length} de{" "}
                                {motorcycles.length} modelos
                            </span>
                        )}
                    </div>

                    {/* Carregamento */}
                    {loading && (
                        <div
                            role="status"
                            className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface"
                        >
                            <LoaderCircle
                                size={36}
                                className="animate-spin text-primary"
                            />

                            <p className="text-sm text-muted">
                                Carregando catálogo...
                            </p>
                        </div>
                    )}

                    {/* Erro */}
                    {!loading && error && (
                        <div
                            role="alert"
                            className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-6"
                        >
                            <AlertCircle
                                size={36}
                                className="text-primary"
                            />

                            <p className="text-center text-muted">
                                {error}
                            </p>
                        </div>
                    )}

                    {/* Sem resultados */}
                    {!loading &&
                        !error &&
                        filteredMotorcycles.length === 0 && (
                            <div className="flex min-h-96 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-6 text-center">
                                <SearchX
                                    size={48}
                                    strokeWidth={1}
                                    className="text-muted"
                                />

                                <h3 className="text-xl">
                                    Nenhuma motocicleta encontrada
                                </h3>

                                <p className="text-sm text-muted">
                                    Tente alterar os filtros da pesquisa.
                                </p>

                                <button
                                    onClick={() => setFilters(defaultFilters)}
                                    className="mt-3 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                                >
                                    Limpar filtros
                                </button>
                            </div>
                        )}

                    {/* Cards */}
                    {!loading &&
                        !error &&
                        filteredMotorcycles.length > 0 && (
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 2xl:grid-cols-3">
                                {filteredMotorcycles.map((motorcycle) => (
                                    <MotorcycleCard
                                        key={motorcycle.slug}
                                        motorcycle={motorcycle}
                                    />
                                ))}
                            </div>
                        )}

                </div>
            </div>
        </section>
    );
}
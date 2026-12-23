import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    GitCompare,
    LoaderCircle,
    AlertCircle,
    RotateCcw,
    Link2,
    Check,
} from "lucide-react";

import { getMotorcycles } from "../services/motorcycleService";

import type { Motorcycle } from "../types/motorcycle";

import CompareSelector from "../components/compare/CompareSelector";
import CompareTable from "../components/compare/CompareTable";

const MAX_MOTORCYCLES = 3;

export default function Compare() {

    const [searchParams, setSearchParams] = useSearchParams();

    const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [onlyDifferences, setOnlyDifferences] = useState(false);
    const [copied, setCopied] = useState(false);
    const [shareError, setShareError] = useState(false);

    useEffect(() => {
        let active = true;

        async function loadMotorcycles() {
            try {
                const data = await getMotorcycles();

                if (active) {
                    setMotorcycles(data);
                }
            } catch (error) {
                console.error(error);

                if (active) {
                    setError("Não foi possível carregar o comparador.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadMotorcycles();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!copied) return;

        const timeout = window.setTimeout(() => {
            setCopied(false);
        }, 2000);

        return () => window.clearTimeout(timeout);
    }, [copied]);

    // Seleção armazenada na URL
    const selectedSlugs = [
        ...new Set(searchParams.getAll("moto")),
    ].filter((slug) =>
        motorcycles.some((motorcycle) => motorcycle.slug === slug)
    ).slice(0, MAX_MOTORCYCLES);

    const selectedMotorcycles = selectedSlugs
        .map((slug) =>
            motorcycles.find((motorcycle) => motorcycle.slug === slug)
        )
        .filter(
            (motorcycle): motorcycle is Motorcycle =>
                motorcycle !== undefined
        );

    function updateSelection(slugs: string[]) {
        const params = new URLSearchParams(searchParams);

        params.delete("moto");

        slugs.forEach((slug) => {
            params.append("moto", slug);
        });

        setSearchParams(params);
        setCopied(false);
        setShareError(false);
    }

    function addMotorcycle(slug: string) {
        if (selectedSlugs.length >= MAX_MOTORCYCLES) return;
        if (selectedSlugs.includes(slug)) return;

        updateSelection([...selectedSlugs, slug]);
    }

    function removeMotorcycle(slug: string) {
        updateSelection(
            selectedSlugs.filter((item) => item !== slug)
        );
    }

    function clearComparison() {
        updateSelection([]);
        setOnlyDifferences(false);
    }

    async function shareComparison() {
        try {
            await navigator.clipboard.writeText(
                window.location.href
            );

            setCopied(true);
            setShareError(false);
        } catch (error) {
            console.error(error);
            setShareError(true);
        }
    }

    return (
        <section className="container-page py-12 md:py-20">

            {/* Cabeçalho */}
            <div className="mb-12 border-b border-border pb-10">

                <div className="mb-4 flex items-center gap-3">
                    <GitCompare
                        size={18}
                        className="text-primary"
                    />

                    <span className="font-mono text-xs uppercase tracking-widest text-primary">
                        MotoVerse / Comparison Lab
                    </span>
                </div>

                <h1 className="text-4xl tracking-tight md:text-6xl">
                    Máquina contra{" "}
                    <span className="text-primary">
                        máquina.
                    </span>
                </h1>

                <p className="mt-5 max-w-2xl leading-relaxed text-muted">
                    Compare até três motocicletas lado a lado.
                    Analise desempenho, dimensões, preços e
                    especificações para tomar decisões mais conscientes.
                </p>

            </div>

            {/* Carregamento */}
            {loading && (
                <div
                    role="status"
                    className="flex min-h-96 flex-col items-center justify-center gap-4"
                >
                    <LoaderCircle
                        size={40}
                        className="animate-spin text-primary"
                    />

                    <p className="text-sm text-muted">
                        Carregando comparador...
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
                        size={40}
                        className="text-primary"
                    />

                    <p className="text-center text-muted">
                        {error}
                    </p>
                </div>
            )}

            {/* Comparador */}
            {!loading && !error && (
                <>

                    <CompareSelector
                        motorcycles={motorcycles}
                        selected={selectedMotorcycles}
                        onAdd={addMotorcycle}
                        onRemove={removeMotorcycle}
                    />

                    {/* Controles */}
                    <div className="mb-6 mt-12 flex flex-col gap-5 border-y border-border py-6 md:flex-row md:items-center md:justify-between">

                        <label className="flex cursor-pointer items-center gap-3">

                            <input
                                type="checkbox"
                                checked={onlyDifferences}
                                onChange={(event) =>
                                    setOnlyDifferences(event.target.checked)
                                }
                                className="h-4 w-4 accent-primary"
                            />

                            <span className="text-sm">
                                Mostrar somente diferenças
                            </span>

                        </label>

                        <div className="flex flex-wrap gap-3">

                            <button
                                type="button"
                                disabled={selectedMotorcycles.length === 0}
                                onClick={clearComparison}
                                className="flex items-center gap-2 rounded-lg border border-border px-4 py-3 text-xs text-muted transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <RotateCcw size={16} />
                                Limpar
                            </button>

                            <button
                                type="button"
                                disabled={selectedMotorcycles.length < 2}
                                onClick={shareComparison}
                                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                {copied ? (
                                    <Check size={16} />
                                ) : (
                                    <Link2 size={16} />
                                )}

                                {copied
                                    ? "Link copiado"
                                    : "Compartilhar comparação"}
                            </button>

                        </div>

                    </div>

                    {shareError && (
                        <p role="alert" className="mb-4 text-sm text-muted">
                            Não foi possível copiar automaticamente.
                            Copie o endereço pela barra do navegador.
                        </p>
                    )}

                    {/* Legenda */}
                    {selectedMotorcycles.length >= 2 && (
                        <div className="mb-5 flex items-center gap-3">

                            <span className="h-2 w-2 shrink-0 rounded-full bg-green-400" />

                            <p className="text-xs leading-relaxed text-muted">
                                O verde destaca o maior ou menor valor
                                conforme o indicador, sem determinar
                                uma vencedora absoluta.
                            </p>

                        </div>
                    )}

                    <CompareTable
                        motorcycles={selectedMotorcycles}
                        onlyDifferences={onlyDifferences}
                    />

                    <p className="mt-6 text-xs leading-relaxed text-muted">
                        Preços e especificações são referências do
                        catálogo. Consulte as fontes oficiais antes
                        de tomar decisões de compra.
                    </p>

                </>
            )}

        </section>
    );
}
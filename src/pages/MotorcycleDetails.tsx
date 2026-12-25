import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ChevronRight,
    LoaderCircle,
    AlertCircle,
    Bike,
} from "lucide-react";

import { getMotorcycleBySlug } from "../services/motorcycleService";
import type { Motorcycle } from "../types/motorcycle";

import MotorcycleGallery from "../components/motorcycles/details/MotorcycleGallery";
import MotorcycleOverview from "../components/motorcycles/details/MotorcycleOverview";
import MotorcycleSpecs from "../components/motorcycles/details/MotorcycleSpecs";
import MotorcycleTechnologies from "../components/motorcycles/details/MotorcycleTechnologies";

export default function MotorcycleDetails() {
    const { slug } = useParams<{ slug: string }>();

    const [motorcycle, setMotorcycle] = useState<Motorcycle | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [selectedColorId, setSelectedColorId] =
        useState<string | null>(null);

    useEffect(() => {
        let active = true;

        async function loadMotorcycle() {
            setLoading(true);
            setError(null);
            setMotorcycle(null);
            setSelectedColorId(null);

            try {
                if (!slug) return;

                const data = await getMotorcycleBySlug(slug);

                if (active) {
                    setMotorcycle(data);
                }
            } catch (error) {
                console.error(error);

                if (active) {
                    setError("Não foi possível carregar a motocicleta.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadMotorcycle();
        window.scrollTo(0, 0);

        return () => {
            active = false;
        };
    }, [slug]);

    if (loading) {
        return (
            <div
                role="status"
                className="flex min-h-[70vh] flex-col items-center justify-center gap-4"
            >
                <LoaderCircle
                    size={40}
                    className="animate-spin text-primary"
                />

                <p className="text-sm text-muted">
                    Carregando motocicleta...
                </p>
            </div>
        );
    }

    if (error || !motorcycle) {
        return (
            <section className="container-page flex min-h-[70vh] flex-col items-center justify-center gap-5 py-16 text-center">
                {error ? (
                    <AlertCircle size={56} className="text-primary" />
                ) : (
                    <Bike
                        size={64}
                        strokeWidth={1}
                        className="text-muted"
                    />
                )}

                <h1 className="text-3xl">
                    {error
                        ? "Erro ao carregar"
                        : "Motocicleta não encontrada"}
                </h1>

                <p className="text-sm text-muted">
                    {error ||
                        "O modelo solicitado não está disponível no catálogo."}
                </p>

                <Link
                    to="/motos"
                    className="mt-4 flex items-center gap-3 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
                >
                    <ArrowLeft size={18} />
                    Voltar ao catálogo
                </Link>
            </section>
        );
    }

    // Variantes cadastradas no Supabase
    const colorVariants = motorcycle.colorVariants ?? [];

    // Cor selecionada ou primeira cor disponível com imagem principal
    const selectedColor =
        colorVariants.find(
            color => color.id === selectedColorId
        ) ??
        colorVariants.find(color => Boolean(color.images?.[0])) ??
        colorVariants[0];

    // Prioriza a galeria da cor selecionada
    const galleryImages = selectedColor
        ? selectedColor.images ?? []
        : motorcycle.images ?? [];

    return (
        <article className="container-page py-8 md:py-12">

            {/* Breadcrumb */}
            <nav
                aria-label="Localização da página"
                className="mb-8 flex flex-wrap items-center gap-2 text-xs text-muted"
            >
                <Link to="/" className="hover:text-primary">
                    Início
                </Link>

                <ChevronRight size={14} />

                <Link to="/motos" className="hover:text-primary">
                    Catálogo
                </Link>

                <ChevronRight size={14} />

                <span className="text-text">
                    {motorcycle.model}
                </span>
            </nav>

            {/* Apresentação */}
            <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">

                <MotorcycleGallery
                    key={`${motorcycle.slug}-${selectedColor?.id ?? "default"}`}
                    images={galleryImages}
                    name={`${motorcycle.brand} ${motorcycle.model}`}
                />

                <MotorcycleOverview
                    motorcycle={motorcycle}
                    selectedColorId={selectedColor?.id}
                    onSelectColor={setSelectedColorId}
                />

            </div>

            {/* Ficha técnica */}
            <MotorcycleSpecs motorcycle={motorcycle} />

            {/* Tecnologias e referências */}
            <MotorcycleTechnologies motorcycle={motorcycle} />

            <div className="border-t border-border py-8">
                <Link
                    to="/motos"
                    className="flex w-fit items-center gap-3 text-sm text-muted transition-colors hover:text-primary"
                >
                    <ArrowLeft size={18} />
                    Explorar outras motocicletas
                </Link>
            </div>

        </article>
    );
}
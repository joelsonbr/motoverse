import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
    ChevronLeft,
    ChevronRight,
    Maximize2,
    X,
    Bike,
} from "lucide-react";

interface MotorcycleGalleryProps {
    images: string[];
    name: string;
}

export default function MotorcycleGallery({
    images,
    name,
}: MotorcycleGalleryProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [fullscreen, setFullscreen] = useState(false);

    function nextImage() {
        setActiveIndex((current) =>
            (current + 1) % images.length
        );
    }

    function previousImage() {
        setActiveIndex((current) =>
            (current - 1 + images.length) % images.length
        );
    }

    useEffect(() => {
        if (!fullscreen || images.length === 0) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setFullscreen(false);
            }

            if (event.key === "ArrowRight") {
                setActiveIndex((current) =>
                    (current + 1) % images.length
                );
            }

            if (event.key === "ArrowLeft") {
                setActiveIndex((current) =>
                    (current - 1 + images.length) % images.length
                );
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [fullscreen, images.length]);

    if (images.length === 0) {
        return (
            <div className="flex aspect-video flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface text-muted">
                <Bike size={64} strokeWidth={1} />
                <p>Imagens indisponíveis</p>
            </div>
        );
    }

    return (
        <div className="min-w-0 space-y-4">

            {/* Imagem principal */}
            <div className="group relative aspect-video overflow-hidden rounded-2xl border border-border bg-surface">

                <AnimatePresence mode="wait">
                    <motion.img
                        key={activeIndex}
                        src={images[activeIndex]}
                        alt={`${name} - imagem ${activeIndex + 1}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="h-full w-full object-contain"
                    />
                </AnimatePresence>

                {/* Contador */}
                <div className="absolute left-4 top-4 rounded-md border border-white/10 bg-black/60 px-3 py-2 font-mono text-xs text-white backdrop-blur-md">
                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                    {String(images.length).padStart(2, "0")}
                </div>

                {/* Ampliar */}
                <button
                    type="button"
                    onClick={() => setFullscreen(true)}
                    aria-label="Ampliar imagem"
                    className="absolute right-4 top-4 rounded-lg bg-black/60 p-3 text-white transition-colors hover:bg-primary"
                >
                    <Maximize2 size={18} />
                </button>

                {/* Navegação */}
                {images.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={previousImage}
                            aria-label="Imagem anterior"
                            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white transition-colors hover:bg-primary"
                        >
                            <ChevronLeft size={22} />
                        </button>

                        <button
                            type="button"
                            onClick={nextImage}
                            aria-label="Próxima imagem"
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white transition-colors hover:bg-primary"
                        >
                            <ChevronRight size={22} />
                        </button>
                    </>
                )}
            </div>

            {/* Miniaturas */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {images.map((image, index) => (
                    <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        aria-label={`Visualizar imagem ${index + 1}`}
                        aria-pressed={activeIndex === index}
                        className={`aspect-video overflow-hidden rounded-lg border-2 bg-surface transition-all ${
                            activeIndex === index
                                ? "border-primary"
                                : "border-border opacity-60 hover:opacity-100"
                        }`}
                    >
                        <img
                            src={image}
                            alt={`${name} - miniatura ${index + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                        />
                    </button>
                ))}
            </div>

            <p className="text-xs text-muted">
                Imagens ilustrativas geradas por inteligência artificial.
            </p>

            {/* Visualização ampliada */}
            <AnimatePresence>
                {fullscreen && (
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Galeria ampliada"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 md:p-12"
                    >
                        <button
                            type="button"
                            autoFocus
                            onClick={() => setFullscreen(false)}
                            aria-label="Fechar galeria"
                            className="absolute right-5 top-5 rounded-full bg-white/10 p-3 text-white hover:bg-primary"
                        >
                            <X size={26} />
                        </button>

                        <img
                            src={images[activeIndex]}
                            alt={`${name} - imagem ampliada`}
                            className="max-h-[80dvh] max-w-full object-contain"
                        />

                        {images.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={previousImage}
                                    aria-label="Imagem anterior"
                                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-primary"
                                >
                                    <ChevronLeft size={28} />
                                </button>

                                <button
                                    type="button"
                                    onClick={nextImage}
                                    aria-label="Próxima imagem"
                                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-primary"
                                >
                                    <ChevronRight size={28} />
                                </button>
                            </>
                        )}

                        <span className="absolute bottom-6 font-mono text-sm text-white">
                            {activeIndex + 1} / {images.length}
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>

        </div>
    );
}
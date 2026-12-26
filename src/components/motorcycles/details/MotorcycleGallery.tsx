import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { views } from "../../../utils/gallery";
import Photo from "../Photo";

export default function MotorcycleGallery({ images, name }: { images: string[]; name: string }) {
    const modal = useRef<HTMLDialogElement>(null);
    const [index, setIndex] = useState(0);
    const alt = name + " — " + views[index][1];
    const move = (delta: number) => setIndex((i) => (i + delta + views.length) % views.length);
    const control =
        "absolute top-1/2 -translate-y-1/2 rounded-full bg-black/65 p-2 text-white hover:bg-primary";
    const arrows = (
        <>
            <button
                className={control + " left-2"}
                aria-label="Ângulo anterior"
                onClick={() => move(-1)}
            >
                <ChevronLeft />
            </button>
            <button className={control + " right-2"} aria-label="Próximo ângulo" onClick={() => move(1)}>
                <ChevronRight />
            </button>
        </>
    );
    return (
        <section
            aria-label="Galeria"
            className="min-w-0"
            onKeyDown={(e) => {
                if (e.key === "ArrowRight") move(1);
                if (e.key === "ArrowLeft") move(-1);
            }}
        >
            <div className="relative aspect-[3/2] overflow-hidden rounded-2xl border border-border bg-surface">
                <Photo src={images[index]} alt={alt} eager className="h-full w-full object-contain" />
                {arrows}
                {images[index] && (
                    <button
                        className="absolute right-3 top-3 rounded-lg bg-black/70 p-3 hover:bg-primary"
                        aria-label="Ampliar imagem"
                        onClick={() => modal.current?.showModal()}
                    >
                        <Maximize2 size={18} />
                    </button>
                )}
            </div>
            <div className="my-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {views.map(([file, label], i) => (
                    <button
                        key={file}
                        aria-pressed={i === index}
                        aria-label={label}
                        className="overflow-hidden rounded-lg border border-border bg-surface text-xs text-muted aria-pressed:border-primary aria-pressed:text-white"
                        onClick={() => setIndex(i)}
                    >
                        <span className="block aspect-video">
                            <Photo compact src={images[i]} alt={label} />
                        </span>
                        <span className="block py-2">{label}</span>
                    </button>
                ))}
            </div>
            <p className="font-mono text-xs text-muted" aria-live="polite">
                {index + 1} / {views.length} · {alt}
            </p>
            <dialog
                ref={modal}
                aria-label="Foto ampliada"
                className="m-auto h-[88dvh] w-[96vw] bg-background text-white backdrop:bg-black/90"
            >
                <Photo src={images[index]} alt={alt} eager className="h-full w-full object-contain" />
                {arrows}
                <button
                    onClick={() => modal.current?.close()}
                    aria-label="Fechar"
                    className="absolute right-3 top-3 rounded-full bg-black/75 p-3"
                >
                    <X />
                </button>
                <p className="absolute bottom-0 left-0 bg-black/70 p-3 text-sm">{alt}</p>
            </dialog>
        </section>
    );
}

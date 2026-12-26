import { useState } from "react";
import { Bike } from "lucide-react";

interface Props {
    src?: string;
    alt: string;
    compact?: boolean;
    eager?: boolean;
    className?: string;
}

export default function Photo({ src, alt, compact, eager, className }: Props) {
    const [failed, setFailed] = useState("");
    if (!src || failed === src)
        return (
            <span
                role="img"
                aria-label={"Imagem indisponível para " + alt}
                className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted"
            >
                <Bike size={compact ? 24 : 54} strokeWidth={1.3} />
                {!compact && <span className="text-xs">Imagem indisponível</span>}
            </span>
        );
    return (
        <img
            src={src}
            alt={alt}
            onError={() => setFailed(src)}
            loading={eager ? "eager" : "lazy"}
            className={className ?? "h-full w-full object-cover"}
        />
    );
}

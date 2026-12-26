import { Link } from "react-router-dom";
import { ArrowUpRight, GitCompare, ArrowDown } from "lucide-react";

export default function Hero() {
    return (
        <section className="hero relative isolate flex items-center overflow-hidden">
            <img src="/images/hero/hero-ninja.webp" fetchPriority="high" alt="" className="hero-art" />
            <div className="container-page">
                <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[.19em]">
                    <span className="h-0.5 w-10 bg-primary" /> Guia de motocicletas
                </div>
                <h1 className="my-6 text-[clamp(3.1rem,6.5vw,7rem)] leading-[.98] tracking-[-.065em]">
                    Sua próxima
                    <br />
                    <span className="text-primary">moto.</span>
                </h1>
                <p className="max-w-sm text-base leading-relaxed text-zinc-300">
                    Explore cada cor e compare potência, peso e preço lado a lado.
                </p>
                <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
                    <Link
                        to="/motos"
                        className="inline-flex items-center gap-3 rounded-lg bg-primary px-5 py-4 text-white hover:bg-primary-hover"
                    >
                        Ver catálogo <ArrowUpRight size={18} />
                    </Link>
                    <Link
                        to="/comparar"
                        className="inline-flex items-center gap-3 rounded-lg border border-white/25 bg-black/35 px-5 py-4 hover:bg-surface"
                    >
                        <GitCompare size={18} /> Comparar
                    </Link>
                </div>
            </div>
            <a
                href="#destaques"
                className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 font-mono text-xs uppercase tracking-widest text-white"
            >
                Destaques <ArrowDown size={16} />
            </a>
        </section>
    );
}

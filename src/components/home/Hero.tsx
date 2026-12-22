
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import {
    ArrowUpRight,
    ArrowDown,
    GitCompare,
} from "lucide-react";

export default function Hero() {
    const reduceMotion = useReducedMotion();

    return (
        <section className="relative isolate flex min-h-[85svh] items-center overflow-hidden">

            {/* Imagem de fundo */}
            <div className="absolute inset-0 -z-20">
                <img
                    src="/images/hero/hero-ninja.webp"
                    alt=""
                    fetchPriority="high"
                    className="h-full w-full object-cover object-[65%_center] md:object-center"
                />
            </div>

            {/* Degradês para legibilidade */}
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/80 to-background/20" />

            <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-transparent to-background/20" />

            {/* Conteúdo principal */}
            <div className="container-page relative py-24">

                <motion.div
                    initial={reduceMotion ? false : { opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.8 }}
                    className="max-w-3xl"
                >

                    {/* Identificação */}
                    <div className="mb-6 flex items-center gap-3">
                        <span className="h-px w-8 bg-primary" />

                        <span className="font-mono text-xs uppercase tracking-widest text-primary">
                            O universo sobre duas rodas
                        </span>
                    </div>

                    {/* Título */}
                    <h1 className="text-5xl leading-[1.05] tracking-tight sm:text-6xl lg:text-8xl">
                        Mais que máquinas.
                        <span className="mt-2 block text-primary">
                            Uma paixão.
                        </span>
                    </h1>

                    {/* Descrição */}
                    <p className="mt-8 max-w-xl text-base leading-relaxed text-muted md:text-lg">
                        Explore motocicletas, compare especificações
                        e descubra a engenharia por trás de cada máquina.
                        Encontre o modelo que combina com você.
                    </p>

                    {/* Botões */}
                    <div className="mt-10 flex flex-col gap-4 sm:flex-row">

                        <Link
                            to="/motos"
                            className="group inline-flex items-center justify-center gap-3 rounded-lg bg-primary px-7 py-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                        >
                            Explorar catálogo

                            <ArrowUpRight
                                size={18}
                                className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                            />
                        </Link>

                        <Link
                            to="/comparar"
                            className="inline-flex items-center justify-center gap-3 rounded-lg border border-white/20 bg-white/5 px-7 py-4 text-sm font-medium backdrop-blur-md transition-colors hover:bg-white/10"
                        >
                            <GitCompare size={18} />
                            Comparar motos
                        </Link>

                    </div>

                </motion.div>
            </div>

            {/* Informações inferiores */}
            <div className="absolute inset-x-0 bottom-0 hidden md:block">
                <div className="container-page flex items-center justify-between border-t border-white/10 py-6">

                    <span className="font-mono text-xs tracking-widest text-muted">
                        01 / DISCOVER
                    </span>

                    <ArrowDown size={18} className="text-muted" />

                    <span className="font-mono text-xs tracking-widest text-muted">
                        MOTOVERSE © {new Date().getFullYear()}
                    </span>

                </div>
            </div>

        </section>
    );
}

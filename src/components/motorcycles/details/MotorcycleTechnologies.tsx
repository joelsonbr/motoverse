import { Cpu, ArrowUpRight, BookOpen } from "lucide-react";
import { motion } from "motion/react";

import type { Motorcycle } from "../../../types/motorcycle";

interface MotorcycleTechnologiesProps {
    motorcycle: Motorcycle;
}

export default function MotorcycleTechnologies({
    motorcycle,
}: MotorcycleTechnologiesProps) {

    return (
        <section className="border-t border-border py-16">

            <span className="font-mono text-xs uppercase tracking-widest text-primary">
                Technology / Innovation
            </span>

            <h2 className="mt-3 text-3xl md:text-4xl">
                Tecnologia e equipamentos.
            </h2>

            <p className="mt-3 max-w-xl text-sm text-muted">
                Conheça os recursos tecnológicos presentes nesta motocicleta.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {motorcycle.technologies?.map((technology, index) => (
                    <motion.article
                        key={`${technology.name}-${index}`}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.3 }}
                        className="rounded-xl border border-border bg-surface p-6"
                    >
                        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Cpu size={24} strokeWidth={1.5} />
                        </div>

                        <h3 className="text-lg">
                            {technology.name}
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-muted">
                            {technology.description ||
                                "Informações detalhadas em breve."}
                        </p>
                    </motion.article>
                ))}
            </div>

            {!motorcycle.technologies?.length && (
                <p className="mt-4 text-sm text-muted">
                    Nenhuma tecnologia cadastrada.
                </p>
            )}

            {/* Fontes */}
            <div className="mt-12 rounded-xl border border-border bg-surface p-6">

                <div className="flex items-center gap-3">
                    <BookOpen
                        size={22}
                        className="text-primary"
                    />

                    <h3 className="text-xl">
                        Fontes e referências
                    </h3>
                </div>

                <p className="mt-3 text-sm text-muted">
                    Consulte as referências utilizadas no cadastro desta motocicleta.
                </p>

                {motorcycle.sources?.length > 0 ? (
                    <div className="mt-6 space-y-3">
                        {motorcycle.sources
                            .filter((source) =>
                                /^https?:\/\//i.test(source.url)
                            )
                            .map((source, index) => (
                                <a
                                    key={`${source.url}-${index}`}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary"
                                >
                                    <div>
                                        <p className="text-sm font-medium">
                                            {source.name}
                                        </p>

                                        <p className="mt-1 text-xs text-muted">
                                            Verificado em: {source.verifiedAt}
                                        </p>
                                    </div>

                                    <ArrowUpRight
                                        size={18}
                                        className="shrink-0 text-primary"
                                    />
                                </a>
                            ))}
                    </div>
                ) : (
                    <p className="mt-5 text-xs text-muted">
                        Fontes ainda não cadastradas.
                        Especificações pendentes de verificação.
                    </p>
                )}

            </div>

        </section>
    );
}
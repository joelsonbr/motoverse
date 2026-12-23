
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

const navigation = [
    { name: "Início", path: "/" },
    { name: "Catálogo", path: "/motos" },
    { name: "Comparador", path: "/comparar" },
];

export default function Footer() {
    return (
        <footer className="border-t border-border bg-surface/40">
            <div className="container-page py-12">

                {/* Conteúdo principal */}
                <div className="grid grid-cols-1 gap-10 md:grid-cols-3">

                    {/* Identidade */}
                    <div>
                        <Link to="/" className="inline-flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                                <span className="font-heading font-bold italic text-white">
                                    MV
                                </span>
                            </div>

                            <span className="font-heading text-xl font-bold">
                                MOTO<span className="text-primary">VERSE</span>
                            </span>
                        </Link>

                        <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
                            Uma nova maneira de explorar o universo das
                            motocicletas. Descubra modelos, compare
                            especificações e conheça cada detalhe.
                        </p>
                    </div>

                    {/* Navegação */}
                    <div>
                        <h3 className="mb-5 text-sm uppercase tracking-widest">
                            Explore
                        </h3>

                        <nav className="flex flex-col gap-3">
                            {navigation.map((item) => (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="group flex w-fit items-center gap-2 text-sm text-muted transition-colors hover:text-primary"
                                >
                                    {item.name}

                                    <ArrowUpRight
                                        size={14}
                                        className="opacity-0 transition-opacity group-hover:opacity-100"
                                    />
                                </Link>
                            ))}
                        </nav>
                    </div>

                    {/* Sobre o projeto */}
                    <div>
                        <h3 className="mb-5 text-sm uppercase tracking-widest">
                            Sobre o projeto
                        </h3>

                        <p className="max-w-xs text-sm leading-relaxed text-muted">
                            Plataforma independente dedicada à informação
                            e comparação de motocicletas.
                        </p>

                        <div className="mt-5 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-green-500" />

                            <span className="font-mono text-xs text-muted">
                                Em desenvolvimento
                            </span>
                        </div>
                    </div>
                </div>

                {/* Rodapé inferior */}
                <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted md:flex-row md:items-center md:justify-between">
                    <p>
                        © {new Date().getFullYear()} MotoVerse.
                        Todos os direitos reservados.
                    </p>

                    <p className="font-mono">
                        MOTOVERSE / V.0.1.0
                    </p>
                </div>

            </div>
        </footer>
    );
}



import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";

const navigation = [
    { name: "Início", path: "/" },
    { name: "Catálogo", path: "/motos" },
    { name: "Comparador", path: "/comparar" },
];

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-xl">

            <div className="container-page flex h-20 items-center justify-between">

                {/* Identidade visual */}
                <NavLink
                    to="/"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3"
                >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                        <span className="font-heading text-lg font-bold italic text-white">
                            MV
                        </span>
                    </div>

                    <span className="font-heading text-xl font-bold tracking-tight">
                        MOTO<span className="text-primary">VERSE</span>
                    </span>
                </NavLink>

                {/* Navegação desktop */}
                <nav className="hidden items-center gap-8 md:flex">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `text-sm font-medium transition-colors ${
                                    isActive
                                        ? "text-primary"
                                        : "text-muted hover:text-text"
                                }`
                            }
                        >
                            {item.name}
                        </NavLink>
                    ))}
                </nav>

                {/* Botão desktop */}
                <NavLink
                    to="/motos"
                    className="hidden items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover md:flex"
                >
                    Explorar motos
                    <ArrowUpRight size={16} />
                </NavLink>

                {/* Botão mobile */}
                <button
                    type="button"
                    aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-navigation"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="rounded-lg border border-border p-2 md:hidden"
                >
                    {menuOpen ? <X size={24} /> : <Menu size={24} />}
                </button>

            </div>

            {/* Navegação mobile */}
            {menuOpen && (
                <nav
                    id="mobile-navigation"
                    className="border-t border-border bg-background px-6 py-4 md:hidden"
                >
                    <div className="flex flex-col gap-2">
                        {navigation.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/"}
                                onClick={() => setMenuOpen(false)}
                                className={({ isActive }) =>
                                    `rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted hover:bg-surface"
                                    }`
                                }
                            >
                                {item.name}
                            </NavLink>
                        ))}
                    </div>
                </nav>
            )}

        </header>
    );
}

import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";

import {
    defaultFilters,
    type CatalogFilter,
    type SortOption,
} from "../../types/catalog";

interface CatalogFiltersProps {
    filters: CatalogFilter;
    brands: string[];
    onChange: (filters: CatalogFilter) => void;
}

const inputStyle =
    "w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text outline-none transition-colors focus:border-primary";

export default function CatalogFilters({
    filters,
    brands,
    onChange,
}: CatalogFiltersProps) {

    function updateFilter<K extends keyof CatalogFilter>(
        key: K,
        value: CatalogFilter[K]
    ) {
        onChange({
            ...filters,
            [key]: value,
        });
    }

    return (
        <aside className="rounded-2xl border border-border bg-surface p-5 md:p-6">

            {/* Cabeçalho */}
            <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <SlidersHorizontal
                        size={20}
                        className="text-primary"
                    />

                    <h2 className="text-lg">
                        Filtros
                    </h2>
                </div>

                <button
                    type="button"
                    onClick={() => onChange(defaultFilters)}
                    className="flex items-center gap-2 text-xs text-muted transition-colors hover:text-primary"
                >
                    <RotateCcw size={14} />
                    Limpar
                </button>
            </div>

            <div className="space-y-6">

                {/* Pesquisa */}
                <div>
                    <label
                        htmlFor="search"
                        className="mb-2 block text-sm text-muted"
                    >
                        Pesquisar motocicleta
                    </label>

                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        />

                        <input
                            id="search"
                            type="search"
                            placeholder="Ex: Ninja 500"
                            value={filters.search}
                            onChange={(event) =>
                                updateFilter("search", event.target.value)
                            }
                            className={`${inputStyle} pl-10`}
                        />
                    </div>
                </div>

                {/* Fabricante */}
                <div>
                    <label
                        htmlFor="brand"
                        className="mb-2 block text-sm text-muted"
                    >
                        Fabricante
                    </label>

                    <select
                        id="brand"
                        value={filters.brand}
                        onChange={(event) =>
                            updateFilter("brand", event.target.value)
                        }
                        className={inputStyle}
                    >
                        <option value="">
                            Todas as marcas
                        </option>

                        {brands.map((brand) => (
                            <option key={brand} value={brand}>
                                {brand}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Faixa de preço */}
                <div className="border-t border-border pt-6">
                    <h3 className="mb-4 text-sm">
                        Faixa de preço
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label
                                htmlFor="minPrice"
                                className="mb-2 block text-xs text-muted"
                            >
                                Mínimo (R$)
                            </label>

                            <input
                                id="minPrice"
                                type="number"
                                min={0}
                                placeholder="0"
                                value={filters.minPrice}
                                onChange={(event) =>
                                    updateFilter("minPrice", event.target.value)
                                }
                                className={inputStyle}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="maxPrice"
                                className="mb-2 block text-xs text-muted"
                            >
                                Máximo (R$)
                            </label>

                            <input
                                id="maxPrice"
                                type="number"
                                min={0}
                                placeholder="Sem limite"
                                value={filters.maxPrice}
                                onChange={(event) =>
                                    updateFilter("maxPrice", event.target.value)
                                }
                                className={inputStyle}
                            />
                        </div>
                    </div>
                </div>

                {/* Cilindrada */}
                <div className="border-t border-border pt-6">
                    <h3 className="mb-4 text-sm">
                        Cilindrada
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label
                                htmlFor="minDisplacement"
                                className="mb-2 block text-xs text-muted"
                            >
                                Mínimo (cc)
                            </label>

                            <input
                                id="minDisplacement"
                                type="number"
                                min={0}
                                placeholder="0"
                                value={filters.minDisplacement}
                                onChange={(event) =>
                                    updateFilter(
                                        "minDisplacement",
                                        event.target.value
                                    )
                                }
                                className={inputStyle}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="maxDisplacement"
                                className="mb-2 block text-xs text-muted"
                            >
                                Máximo (cc)
                            </label>

                            <input
                                id="maxDisplacement"
                                type="number"
                                min={0}
                                placeholder="Sem limite"
                                value={filters.maxDisplacement}
                                onChange={(event) =>
                                    updateFilter(
                                        "maxDisplacement",
                                        event.target.value
                                    )
                                }
                                className={inputStyle}
                            />
                        </div>
                    </div>
                </div>

                {/* Ordenação */}
                <div className="border-t border-border pt-6">
                    <label
                        htmlFor="sort"
                        className="mb-2 block text-sm text-muted"
                    >
                        Ordenar por
                    </label>

                    <select
                        id="sort"
                        value={filters.sort}
                        onChange={(event) =>
                            updateFilter(
                                "sort",
                                event.target.value as SortOption
                            )
                        }
                        className={inputStyle}
                    >
                        <option value="default">Padrão</option>
                        <option value="price-asc">Menor preço</option>
                        <option value="price-desc">Maior preço</option>
                        <option value="displacement-desc">
                            Maior cilindrada
                        </option>
                        <option value="power-desc">Maior potência</option>
                        <option value="weight-asc">Menor peso</option>
                    </select>
                </div>

            </div>
        </aside>
    );
}
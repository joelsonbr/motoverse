export type SortOption =
    | "default"
    | "price-asc"
    | "price-desc"
    | "displacement-desc"
    | "power-desc"
    | "weight-asc";

export interface CatalogFilter {
    search: string;
    brand: string;
    minPrice: string;
    maxPrice: string;
    minDisplacement: string;
    maxDisplacement: string;
    sort: SortOption;
}

export const defaultFilters: CatalogFilter = {
    search: "",
    brand: "",
    minPrice: "",
    maxPrice: "",
    minDisplacement: "",
    maxDisplacement: "",
    sort: "default",
};
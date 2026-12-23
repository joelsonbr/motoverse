import type { Motorcycle } from "../types/motorcycle";
import type { CatalogFilter } from "../types/catalog";

export function filterMotorcycles(
    motorcycles: Motorcycle[],
    filters: CatalogFilter
): Motorcycle[] {

    const search = filters.search.trim().toLowerCase();

    const result = motorcycles.filter((motorcycle) => {

        const name =
            `${motorcycle.brand} ${motorcycle.model} ${motorcycle.year}`
                .toLowerCase();

        const matchesSearch = name.includes(search);

        const matchesBrand =
            !filters.brand || motorcycle.brand === filters.brand;

        const price = motorcycle.price;
        const displacement = motorcycle.engine.displacement;

        const matchesMinPrice =
            filters.minPrice === "" ||
            (price !== null && price >= Number(filters.minPrice));

        const matchesMaxPrice =
            filters.maxPrice === "" ||
            (price !== null && price <= Number(filters.maxPrice));

        const matchesMinDisplacement =
            filters.minDisplacement === "" ||
            (displacement !== null &&
                displacement >= Number(filters.minDisplacement));

        const matchesMaxDisplacement =
            filters.maxDisplacement === "" ||
            (displacement !== null &&
                displacement <= Number(filters.maxDisplacement));

        return (
            matchesSearch &&
            matchesBrand &&
            matchesMinPrice &&
            matchesMaxPrice &&
            matchesMinDisplacement &&
            matchesMaxDisplacement
        );
    });

    switch (filters.sort) {
        case "price-asc":
            return result.sort(
                (a, b) =>
                    (a.price ?? Infinity) -
                    (b.price ?? Infinity)
            );

        case "price-desc":
            return result.sort(
                (a, b) =>
                    (b.price ?? -Infinity) -
                    (a.price ?? -Infinity)
            );

        case "displacement-desc":
            return result.sort(
                (a, b) =>
                    (b.engine.displacement ?? -Infinity) -
                    (a.engine.displacement ?? -Infinity)
            );

        case "power-desc":
            return result.sort(
                (a, b) =>
                    (b.engine.power ?? -Infinity) -
                    (a.engine.power ?? -Infinity)
            );

        case "weight-asc":
            return result.sort(
                (a, b) =>
                    (a.dimensions.weight ?? Infinity) -
                    (b.dimensions.weight ?? Infinity)
            );

        default:
            return result;
    }
}
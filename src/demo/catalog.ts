import models from "./models.json";
import colors from "./colors.json";
import { imageOrder } from "../utils/gallery";
import type { Motorcycle, ColorVariant } from "../types/motorcycle";

const assets = import.meta.glob<string>("../assets/motorcycles/**/*.webp", {
    eager: true,
    import: "default",
});

export const catalog: Motorcycle[] = models.map((moto) => {
    const path = "../assets/motorcycles/" + moto.slug.replace("-", "/") + "/";
    const photos = (folder = "") => imageOrder.map((file) => assets[path + folder + file] || "");
    const variants = (colors as Record<string, ColorVariant[]>)[moto.slug] ?? [];
    return {
        ...moto,
        colors: variants.length ? variants.map((v) => v.name) : moto.colors,
        colorVariants: variants.map((v) => ({ ...v, images: photos(v.id + "/") })),
        images: photos(),
    };
});

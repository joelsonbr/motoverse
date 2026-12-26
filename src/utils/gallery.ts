import type { Motorcycle } from "../types/motorcycle";

export const views = [
    ["main.webp", "Principal"],
    ["side.webp", "Lateral"],
    ["front.webp", "Frente"],
    ["rear.webp", "Traseira"],
    ["dashboard.webp", "Painel"],
    ["engine.webp", "Motor"],
] as const;

export const imageOrder: string[] = views.map(([file]) => file);

// Os índices dos ângulos permanecem estáveis, inclusive nas galerias incompletas.
export function toSlots(images: string[] = []) {
    const slots = imageOrder.map(() => "");
    const unknown: [number, string][] = [];
    images.forEach((url, index) => {
        if (typeof url !== "string" || !url.trim()) return;
        const file = url.split(/[?#]/)[0].split("/").pop() ?? "";
        let name = file;
        try {
            name = decodeURIComponent(file);
        } catch {
            /* URL antiga */
        }
        const slot = imageOrder.indexOf(name.toLowerCase());
        if (slot >= 0) slots[slot] = url;
        else unknown.push([index, url]);
    });
    for (const [index, url] of unknown) {
        if (index < slots.length && !slots[index]) slots[index] = url;
    }
    return slots;
}

export function galleryFor(moto: Motorcycle, id?: string | null) {
    const variants = (moto.colorVariants ?? []).map((v) => ({
        ...v,
        images: toSlots(v.images ?? []),
    }));
    const color =
        variants.find((v) => v.id === id) ??
        variants.find((v) => v.images[0]) ??
        variants.find((v) => v.images.some(Boolean)) ??
        variants[0];
    return { color, images: color ? color.images : toSlots(moto.images ?? []) };
}

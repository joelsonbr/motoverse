import { database } from "../lib/supabase";
import type { Motorcycle } from "../types/motorcycle";
import { galleryFor } from "../utils/gallery";

async function list(): Promise<Motorcycle[]> {
    if (import.meta.env.MODE === "demo") return (await import("../demo/catalog")).catalog;
    const result: Motorcycle[] = [];
    const size = 100;
    for (let start = 0; ; start += size) {
        const { data, error } = await database()
            .from("motorcycles")
            .select("*")
            .order("slug")
            .range(start, start + size - 1);
        if (error) throw error;
        result.push(...data);
        if (data.length < size) return result;
    }
}

let pending: Promise<Motorcycle[]> | undefined;
export function getMotorcycles() {
    return (pending ??= list()
        .then((rows) =>
            rows.map((moto) => ({
                ...moto,
                images: galleryFor(moto).images,
            })),
        )
        .finally(() => {
            pending = undefined;
        }));
}

export async function getMotorcycleBySlug(slug: string): Promise<Motorcycle | null> {
    if (import.meta.env.MODE === "demo") {
        return (await getMotorcycles()).find((m) => m.slug === slug) ?? null;
    }
    const { data, error } = await database()
        .from("motorcycles")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
    if (error) throw error;
    return data;
}

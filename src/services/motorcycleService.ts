import { supabase } from "../lib/supabase";
import type { Motorcycle } from "../types/motorcycle";

export async function getMotorcycles(): Promise<Motorcycle[]> {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*");

    if (error) {
        throw new Error(error.message);
    }

    return data;
}

export async function getFeaturedMotorcycles(): Promise<Motorcycle[]> {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*")
        .eq("featured", true);

    if (error) {
        throw new Error(error.message);
    }

    return data;
}

export async function getMotorcycleBySlug(
    slug: string
): Promise<Motorcycle | null> {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

    if (error) {
        throw new Error(error.message);
    }

    return data;
}
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;
export function database() {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || key.startsWith("sb_secret_")) {
        throw new Error("Confira o arquivo .env.local ou execute npm run demo.");
    }
    return (client ??= createClient(url, key));
}

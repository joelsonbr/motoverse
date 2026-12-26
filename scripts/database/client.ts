import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

export function catalogClient(write = false) {
    dotenv.config({ path: ".env.seed", quiet: true });
    const url = process.env.SUPABASE_URL;
    const key = (!write && process.env.SUPABASE_PUBLISHABLE_KEY) || process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("Confira SUPABASE_URL e a chave em .env.seed.");
    return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

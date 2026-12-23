
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import motorcycles from "../../src/data/motorcycles.json";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas!");
}

const supabase = createClient(url, key);

async function seed() {
    console.log("Iniciando importação...");
    console.log("Total de motos:", motorcycles.length);

    const { data, error } = await supabase
        .from("motorcycles")
        .upsert(motorcycles, {
            onConflict: "slug",
        })
        .select();

    if (error) {
        console.error("Erro:", error.message);
        process.exitCode = 1;
        return;
    }

    console.log("Importação concluída!");
    console.log("Motos importadas:", data.length);
}

seed();

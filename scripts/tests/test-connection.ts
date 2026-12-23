
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas!");
}

const supabase = createClient(url, key);

async function testarConexao() {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*")
        .limit(1);

    if (error) {
        console.error("Erro:", error.message);
        process.exitCode = 1;
        return;
    }

    console.log("Conexão realizada com sucesso!");
    console.log("Dados:", data);
}

testarConexao();

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { bytesSync } from "node:stream/iter";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas!");
}

const supabase = createClient(url, key);

async function tabela() {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*")
        .eq("brand", "Kawasaki")
        .gte("price", 40000)
        .lte("price", 60000)
        .order("price", { ascending: false });

    if (error) {
        console.error("Erro ao consultar motorcycles:", error);
        return;
    }

    console.log(data);
}

//tabela();

async function buscarMoto(
    moto: string,
    valorInicial: number,
    valorFinal: number
) {
    const { data, error } = await supabase
        .from("motorcycles")
        .select("*")
        .eq("brand", moto)
        .gte("price", valorInicial)
        .lte("price", valorFinal)
        .order("price", { ascending: false });

        if (error) {
            throw new Error(error.message);
        }

        return data;
}

async function main() {
    const resultado = await buscarMoto(
        "Kawasaki",
        40000,
        60000
    );

    console.log(resultado);
}

main();
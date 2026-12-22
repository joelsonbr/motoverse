import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas!");
}

const supabase = createClient(url, key);

async function createBucket() {
    const { data: buckets, error: listError } =
        await supabase.storage.listBuckets();

    if (listError) {
        throw new Error(listError.message);
    }

    const exists = buckets.some(
        bucket => bucket.id === "motorcycles"
    );

    if (exists) {
        console.log("O bucket já existe!");
        return;
    }

    const { data, error } = await supabase.storage
        .createBucket("motorcycles", {
            public: true,
            fileSizeLimit: 5 * 1024 * 1024,
            allowedMimeTypes: ["image/webp"],
        });

    if (error) {
        throw new Error(error.message);
    }

    console.log("Bucket criado com sucesso!");
    console.log(data);
}

createBucket().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
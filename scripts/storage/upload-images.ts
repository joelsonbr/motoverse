import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

dotenv.config({ path: ".env.seed" });

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    throw new Error("Credenciais não encontradas!");
}

const supabase = createClient(url, key);

const motorcycles = [
    {
        slug: "kawasaki-ninja-500-se-2026",
        folder: "kawasaki/ninja-500-se-2026",
    },
    {
        slug: "kawasaki-ninja-zx-4r-se-2026",
        folder: "kawasaki/ninja-zx-4r-se-2026",
    },
    {
        slug: "yamaha-r15-2026",
        folder: "yamaha/r15-2026",
    },
];

const imageOrder = [
    "main.webp",
    "side.webp",
    "front.webp",
    "rear.webp",
    "dashboard.webp",
    "engine.webp",
];

async function uploadImages() {
    for (const motorcycle of motorcycles) {

        console.log(`\nProcessando: ${motorcycle.slug}`);

        const folderPath = path.join(
            process.cwd(),
            "src",
            "assets",
            "motorcycles",
            motorcycle.folder
        );

        const files = await readdir(folderPath);

        const images: string[] = [];

        if (!files.includes("main.webp")) {
            throw new Error(
                `Imagem principal ausente: ${motorcycle.slug}`
            );
        }

        for (const file of imageOrder) {

            if (!files.includes(file)) {
                console.log(`Imagem ausente: ${file}`);
                continue;
            }

            const localPath = path.join(folderPath, file);

            const storagePath =
                `${motorcycle.folder}/${file}`;

            const buffer = await readFile(localPath);

            const { error } = await supabase.storage
                .from("motorcycles")
                .upload(storagePath, buffer, {
                    contentType: "image/webp",
                    upsert: true,
                });

            if (error) {
                throw new Error(error.message);
            }

            const { data } = supabase.storage
                .from("motorcycles")
                .getPublicUrl(storagePath);

            images.push(data.publicUrl);

            console.log(`Enviada: ${file}`);
        }

        const { error: updateError } = await supabase
            .from("motorcycles")
            .update({ images })
            .eq("slug", motorcycle.slug)
            .select("slug")
            .single();

        if (updateError) {
            throw new Error(updateError.message);
        }

        console.log(
            `Banco atualizado: ${images.length} imagens`
        );
    }

    console.log("\nUpload finalizado com sucesso!");
}

uploadImages().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
import { catalogClient } from "../database/client.ts";
const supabase = catalogClient(true);

async function createBucket() {
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
        throw new Error(listError.message);
    }

    const exists = buckets.some((bucket) => bucket.id === "motorcycles");

    if (exists) {
        console.log("O bucket já existe!");
        return;
    }

    const { data, error } = await supabase.storage.createBucket("motorcycles", {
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

createBucket().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});

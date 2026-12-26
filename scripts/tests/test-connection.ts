import { catalogClient } from "../database/client.ts";

const { error, count } = await catalogClient()
    .from("motorcycles")
    .select("slug,colorVariants,images", { count: "exact", head: true });
if (error) {
    console.error("Falha ao consultar o catálogo:", error.message);
    process.exitCode = 1;
} else {
    console.log("Conexão realizada. Modelos disponíveis:", count);
}

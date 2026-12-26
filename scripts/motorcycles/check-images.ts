import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { imageOrder } from "../../src/utils/gallery.ts";
import { checkWebP } from "../storage/webp.ts";

const {
    values: { model },
} = parseArgs({ options: { model: { type: "string" } } });
const root = "src/assets/motorcycles";
let total = 0,
    missing = 0,
    galleries = 0;
async function scan(path: string, parts: string[]) {
    const entries = await readdir(path, { withFileTypes: true });
    const files = entries.filter((e) => e.isFile() && !e.name.startsWith(".")).map((e) => e.name);
    const folders = entries.filter((e) => e.isDirectory());
    if (files.length || (parts.length >= 2 && !folders.length)) {
        if (parts.length < 2 || parts.length > 3) throw new Error("Pasta inesperada: " + path);
        galleries++;
        const absent = imageOrder.filter((file) => !files.includes(file));
        missing += absent.length;
        console.log(
            parts.join("/") + "  " + (6 - absent.length) + "/6",
            absent.length ? "• faltam " + absent.join(", ") : "✓",
        );
        for (const name of files) {
            if (!imageOrder.includes(name)) {
                console.warn("Ignorado:", join(path, name));
                continue;
            }
            const file = join(path, name);
            await checkWebP(await readFile(file), file);
            total++;
        }
    }
    for (const entry of folders) {
        const next = [...parts, entry.name];
        if (model && next.length === 2 && next.join("-") !== model) continue;
        await scan(join(path, entry.name), next);
    }
}
await scan(root, []);
if (!galleries) throw new Error("Nenhuma galeria encontrada para o filtro.");
console.log(galleries, "galerias |", total, "WebP válidos |", missing, "ausências");

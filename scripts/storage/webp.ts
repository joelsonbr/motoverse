import sharp from "sharp";

export async function checkWebP(buffer: Buffer, file: string) {
    if (buffer.length > 5 * 1024 * 1024) throw new Error("Arquivo acima de 5 MB: " + file);
    try {
        const image = sharp(buffer, { failOn: "warning" });
        const meta = await image.metadata();
        if (meta.format !== "webp") throw new Error();
        await image.stats();
    } catch {
        throw new Error("WebP ilegível ou corrompido: " + file);
    }
}

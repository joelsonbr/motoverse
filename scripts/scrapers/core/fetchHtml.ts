export async function fetchHtml(url: string): Promise<string> {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
        throw new Error(`Erro HTTP: ${response.status}`);
    }

    return response.text();
}

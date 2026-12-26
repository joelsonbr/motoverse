import { useEffect, useState } from "react";
import { getMotorcycles } from "../services/motorcycleService";
import type { Motorcycle } from "../types/motorcycle";

export function useCatalog() {
    const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let active = true;
        getMotorcycles()
            .then((rows) => {
                if (active) setMotorcycles(rows);
            })
            .catch((reason) => {
                if (active)
                    setError(
                        reason instanceof Error && reason.message.includes(".env.local")
                            ? reason.message
                            : "Não foi possível carregar as motos. Confira sua conexão.",
                    );
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [attempt]);
    function retry() {
        setError(null);
        setLoading(true);
        setAttempt((n) => n + 1);
    }
    return { motorcycles, loading, error, retry };
}

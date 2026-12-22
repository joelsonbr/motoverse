import { useState, useEffect } from "react";
import { getMotorcycles } from "../services/motorcycleService";
import MotorcycleCard from "../components/motorcycles/MotorcycleCard";
import type { Motorcycle } from "../types/motorcycle";

function Catalog() {
  const [motorcycles, setMotorcycles] = useState<Motorcycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function carregarMotos() {
      try {
        const data = await getMotorcycles();
        setMotorcycles(data);
      } catch (erro) {
        setError("Não foi possivel carregar as motos.");
        console.error(erro);
      } finally {
        setLoading(false);
      }
    }

    carregarMotos();
  }, []);

  if (loading) {
    return <h1>Carregando motocicletas...</h1>
  }

  if (error) {
    return <h1>{error}</h1>
  }

  return (
    <section className="container-page py-16">

      <div className="mb-10">
        <span className="font-mono text-xs uppercase tracking-widest text-primary">
          MotoVerse / Collection
        </span>

        <h1 className="mt-3 text-4xl md:text-5xl">
          Catálogo de motocicletas
        </h1>

        <p className="mt-4 text-muted">
          Explore modelos, tecnologias e especificações.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {motorcycles.map((motorcycle) => (
          <MotorcycleCard
            key={motorcycle.slug}
            motorcycle={motorcycle}
          />
        ))}
      </div>

    </section>
  );
}

export default Catalog;
import { useState, useEffect } from "react";
import { getMotorcycles } from "../services/motorcycleService";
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
    <div>
      <h1>Motor</h1>
      <p>O universo sobre duas rodas.</p>

      {motorcycles.map((moto) => (
        <div key={moto.slug}>
          <h2>{moto.model}</h2>
          <p>Marca: {moto.brand}</p>
          <p>Preco: R$ {moto.price}</p>
          <p>Potênci: {moto.engine.power}</p>
        </div>
      ))}
    </div>
  );
}

export default Catalog;
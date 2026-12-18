import motorcyclesData from "./data/motorcycles.json";
import type { Motorcycle } from "./types/motorcycle";

function App() {
  const motorcycles: Motorcycle[] = motorcyclesData;

  return (
    <div>
      <h1>MotoVerse</h1>
      <p>O universo sobre duas rodas.</p>

      {motorcycles.map((motorcycle) => (
        <div key={motorcycle.slug}>
          <h2>{motorcycle.model}</h2>
          <p>Marca: {motorcycle.brand}</p>
          <p>Ano: {motorcycle.year}</p>
          <p>Preço: R$ {motorcycle.price}</p>
          <p>Potência: {motorcycle.engine.power}</p>
          <p>Cilindrada: {motorcycle.engine.displacement}</p>
          <hr />
        </div>
      ))}
    </div>
  );
}

export default App;
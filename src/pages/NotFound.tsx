import { Link } from "react-router-dom";

export default function NotFound() {
    return (
        <section className="container-page grid min-h-[65vh] place-content-center gap-6 text-center">
            <span className="font-mono text-primary">404 / MotoVerse</span>
            <h1 className="text-4xl">Página não encontrada</h1>
            <Link className="justify-self-center rounded-lg bg-primary px-6 py-3 text-white" to="/motos">
                Abrir catálogo
            </Link>
        </section>
    );
}

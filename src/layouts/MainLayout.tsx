import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

export default function MainLayout() {
    return (
        <div className="flex min-h-dvh flex-col">
            <Navbar />
            {import.meta.env.MODE === "demo" && (
                <p className="bg-surface py-1 text-center font-mono text-xs text-muted">
                    Demonstração local · Dados de exemplo
                </p>
            )}

            <main className="flex-1">
                <Outlet />
            </main>

            <Footer />
        </div>
    );
}

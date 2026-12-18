import { NavLink } from "react-router-dom";

export default function Navbar() {
    return (
        <nav>
            <NavLink to="/" end>MotoVerse</NavLink>
            <NavLink to="/motos">Catálogo</NavLink>
            <NavLink to="/comparar">Comparar</NavLink>
        </nav>
    );
}
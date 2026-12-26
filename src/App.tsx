import { BrowserRouter, Route, Routes } from "react-router-dom";

import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import MotorcycleDetails from "./pages/MotorcycleDetails";
import Compare from "./pages/Compare";
import NotFound from "./pages/NotFound";
import MainLayout from "./layouts/MainLayout";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/motos" element={<Catalog />} />
                    <Route path="/motos/:slug" element={<MotorcycleDetails />} />
                    <Route path="/comparar" element={<Compare />} />
                    <Route path="/*" element={<NotFound />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;

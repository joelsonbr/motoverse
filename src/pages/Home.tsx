import { useCatalog } from "../hooks/useCatalog";
import Hero from "../components/home/Hero";
import Stats from "../components/home/Stats";
import FeaturedMotorcycles from "../components/home/FeaturedMotorcycles";

export default function Home() {
    const catalog = useCatalog();
    return (
        <>
            <Hero />
            <Stats {...catalog} />
            <FeaturedMotorcycles
                {...catalog}
                motorcycles={catalog.motorcycles.filter((m) => m.featured)}
            />
        </>
    );
}

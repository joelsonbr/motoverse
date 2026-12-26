export interface ScrapedTechnology {
    name: string;
    description: string;
    details: string | null;
    image: string | null;
    source: string;
}

export interface ScrapedFeature {
    name: string;
    description: string;
    details: string | null;
    image: string | null;
    source: string;
}

export interface ScrapedMotorcycle {
    brand: string;
    model: string;
    year: number;
    price: number | null;
    priceSource?: string;
    currency: string;
    includesFreight: boolean | null;

    image: string | null;
    colors: string[];

    specifications: Record<string, string>;

    technologies: ScrapedTechnology[];
    features: ScrapedFeature[];

    source: string;
    checkedAt: string;
}

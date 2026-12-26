export interface Theme {
    primary: string;
    secondary: string;
    background: string;
}

export interface Source {
    name: string;
    url: string;
    verifiedAt: string;
    officialImage?: string;
}

export interface Technology {
    name: string;
    description: string;
}

export interface Tires {
    front: string;
    rear: string;
}

export interface Suspension {
    front: string;
    rear: string;
}

export interface Brakes {
    front: string;
    rear: string;
    abs: boolean | null;
}

export interface Dimensions {
    weight: number | null;
    seatHeight: number | null;
    fuelCapacity: number | null;
    length: number | null;
    width: number | null;
    height: number | null;
}

export interface Engine {
    displacement: number | null;
    cylinders: number | null;
    valves: number | null;
    power: number | null;
    torque: number | null;
    cooling: string;
    transmission: number | null;
}

export interface ColorVariant {
    id: string;
    name: string;
    hex: string[];
    images: string[];
}

export interface Motorcycle {
    slug: string;
    brand: string;
    model: string;
    year: number;
    category: string;
    price: number | null;
    description: string;
    featured: boolean;

    engine: Engine;
    dimensions: Dimensions;
    brakes: Brakes;
    suspension: Suspension;
    tires: Tires;
    technologies: Technology[];

    colors: string[];
    colorVariants?: ColorVariant[];
    images: string[];

    sources: Source[];
    theme: Theme;
}

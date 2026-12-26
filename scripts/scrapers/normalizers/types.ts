import type { ScrapedTechnology, ScrapedFeature } from "../core/types";

export interface NormalizedEngine {
    type: string | null;
    displacement: number | null;
    cylinders: number | null;
    valves: number | null;
    valveSystem: string | null;
    power: number | null;
    powerRpm: number | null;
    torque: number | null;
    torqueRpm: number | null;
    compressionRatio: string | null;
    bore: number | null;
    stroke: number | null;
    cooling: string | null;
    fuelSystem: string | null;
    lubrication: string | null;
    starter: string | null;
    ignition: string | null;
    transmission: number | null;
    clutch: string | null;
    finalDrive: string | null;
}

export interface NormalizedDimensions {
    weight: number | null;
    dryWeight: number | null;
    seatHeight: number | null;
    fuelCapacity: number | null;
    length: number | null;
    width: number | null;
    height: number | null;
    wheelbase: number | null;
    groundClearance: number | null;
}

export interface NormalizedBrakes {
    front: string | null;
    rear: string | null;
    frontDiameter: number | null;
    rearDiameter: number | null;
    frontCaliper: string | null;
    rearCaliper: string | null;
    abs: boolean | null;
}

export interface NormalizedSuspension {
    front: string | null;
    rear: string | null;
    frontDiameter: number | null;
    frontTravel: number | null;
    rearTravel: number | null;
}

export interface NormalizedChassis {
    frame: string | null;
    caster: number | null;
    trail: number | null;
    steeringAngle: string | null;
}

export interface NormalizedTires {
    front: string | null;
    rear: string | null;
}

export interface NormalizedMotorcycle {
    warnings?: string[];
    slug: string;
    brand: string;
    model: string;
    year: number;

    price: number | null;
    priceSource?: string;
    currency: string;
    includesFreight: boolean | null;

    image: string | null;
    colors: string[];

    engine: NormalizedEngine;
    dimensions: NormalizedDimensions;
    brakes: NormalizedBrakes;
    suspension: NormalizedSuspension;
    chassis: NormalizedChassis;
    tires: NormalizedTires;

    technologies: ScrapedTechnology[];
    features: ScrapedFeature[];

    rawSpecifications: Record<string, string>;

    source: string;
    checkedAt: string;
}

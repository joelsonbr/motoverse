import type { Motorcycle } from "./motorcycle";

export type ComparisonValue =
    | string
    | number
    | boolean
    | null;

export type ComparisonDirection =
    | "higher"
    | "lower"
    | "neutral";

export interface ComparisonField {
    label: string;
    unit?: string;
    direction: ComparisonDirection;
    getValue: (motorcycle: Motorcycle) => ComparisonValue;
}

export interface ComparisonSection {
    title: string;
    fields: ComparisonField[];
}
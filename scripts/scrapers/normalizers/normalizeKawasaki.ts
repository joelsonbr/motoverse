
import type { ScrapedMotorcycle } from "../core/types";
import type { NormalizedMotorcycle } from "./types";

import {
    parseText,
    parseNumber,
    parseInteger,
    parseRpm,
    parseDimensions,
    parseBoreStroke,
    parseCylinders,
    parseCooling,
    createSlug,
} from "./parsers";

export function normalizeKawasaki(
    motorcycle: ScrapedMotorcycle
): NormalizedMotorcycle {

    const specs = motorcycle.specifications;

    const dimensions = parseDimensions(
        specs["C x L x A"]
    );

    const boreStroke = parseBoreStroke(
        specs["Diâmetro x Curso"]
    );

    const engineType = specs["Tipo de motor"];
    const valveSystem = specs["Sistema de válvulas"];

    const hasAbs = motorcycle.technologies.some(
        technology => /^ABS$/i.test(technology.name.trim())
    );

    return {

        slug: createSlug(
            `${motorcycle.brand} ${motorcycle.model} ${motorcycle.year}`
        ),

        brand: motorcycle.brand,
        model: motorcycle.model,
        year: motorcycle.year,

        price: motorcycle.price,
        currency: motorcycle.currency,
        includesFreight: motorcycle.includesFreight,

        image: motorcycle.image,
        colors: motorcycle.colors,

        engine: {
            type: parseText(engineType),

            displacement: parseNumber(
                specs["Deslocamento"]
            ),

            cylinders: parseCylinders(engineType),
            valves: parseInteger(valveSystem),
            valveSystem: parseText(valveSystem),

            power: parseNumber(
                specs["Potência máxima"]
            ),

            powerRpm: parseRpm(
                specs["Potência máxima"]
            ),

            torque: parseNumber(
                specs["Torque máximo"]
            ),

            torqueRpm: parseRpm(
                specs["Torque máximo"]
            ),

            compressionRatio: parseText(
                specs["Taxa de Compressão"]
            ),

            ...boreStroke,

            cooling: parseCooling(engineType),

            fuelSystem: parseText(
                specs["Sistema de combustível"]
            ),

            lubrication: parseText(
                specs["Lubrificação"]
            ),

            starter: parseText(
                specs["Sistema de partida"]
            ),

            ignition: parseText(
                specs["Ignição"]
            ),

            transmission: parseInteger(
                specs["Transmissão"]
            ),

            clutch: parseText(
                specs["Embreagem"]
            ),

            finalDrive: parseText(
                specs["Última marcha"]
            ),
        },

        dimensions: {

            ...dimensions,

            weight: parseNumber(
                specs["Peso em ordem de marcha*"]
            ),

            dryWeight: parseNumber(
                specs["Peso a seco estimado**"]
            ),

            seatHeight: parseInteger(
                specs["Altura do assento"]
            ),

            fuelCapacity: parseNumber(
                specs["Capacidade de combustível"]
            ),

            wheelbase: parseInteger(
                specs["Entre-eixos"]
            ),

            groundClearance: parseInteger(
                specs["Vão livre do solo"]
            ),
        },

        brakes: {

            front: parseText(
                specs["Tipo do freio dianteiro"]
            ),

            rear: parseText(
                specs["Tipo do freio traseiro"]
            ),

            frontDiameter: parseInteger(
                specs["Diâmentro do freio"] ??
                specs["Diâmetro do freio dianteiro"]
            ),

            rearDiameter: parseInteger(
                specs["Diâmetro do freio traseiro"]
            ),

            frontCaliper: parseText(
                specs["Tipo do caliper de freio"]
            ),

            rearCaliper: parseText(
                specs["Tipo do caliper do freio traseiro"]
            ),

            abs: hasAbs ? true : null,
        },

        suspension: {

            front: parseText(
                specs["Tipo da suspensão dianteira"]
            ),

            rear: parseText(
                specs["Tipo da suspensão traseira"]
            ),

            frontDiameter: parseInteger(
                specs["Diâmetro da suspensão dianteira"]
            ),

            frontTravel: parseInteger(
                specs["Curso da roda dianteira"]
            ),

            rearTravel: parseInteger(
                specs["Curso da roda traseira"]
            ),
        },

        chassis: {

            frame: parseText(
                specs["Tipo de quadro"]
            ),

            caster: parseNumber(
                specs["Caster (Ângulo de inclinação)"]
            ),

            trail: parseInteger(
                specs["Trail"]
            ),

            steeringAngle: parseText(
                specs["Ângulo de esterço D/E"]
            ),
        },

        tires: {

            front: parseText(
                specs["Pneu, dianteiro"]
            ),

            rear: parseText(
                specs["Pneu, traseiro"]
            ),
        },

        technologies: motorcycle.technologies,
        features: motorcycle.features,

        rawSpecifications: motorcycle.specifications,

        source: motorcycle.source,
        checkedAt: motorcycle.checkedAt,
    };
}

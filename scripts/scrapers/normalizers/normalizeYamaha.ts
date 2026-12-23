import type { ScrapedMotorcycle } from "../core/types";
import type { NormalizedMotorcycle } from "./types";

import {
    parseText,
    parseNumber,
    parseInteger,
    parseRpm,
    parseDimensions,
    parseBoreStroke,
    parseCooling,
    createSlug,
} from "./parsers";

export function normalizeYamaha(
    motorcycle: ScrapedMotorcycle
): NormalizedMotorcycle {

    const s = motorcycle.specifications;

    const dimensions = parseDimensions(
        s["Comprimento x Largura x Altura"]
    );

    const boreStroke = parseBoreStroke(
        s["Diâmetro X curso"]
    );

    const engineType = s["Tipo"];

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
            displacement: parseNumber(s["Cilindrada"]),
            cylinders: parseInteger(s["Cilindros"]),
            valves: parseInteger(
                engineType?.match(/(\d+)\s*válvulas/i)?.[1]
            ),
            valveSystem: parseText(
                engineType?.match(/SOHC|DOHC/i)?.[0]
            ),
            power: parseNumber(s["Potência Máxima"]),
            powerRpm: parseRpm(s["Potência Máxima"]),
            torque: parseNumber(s["Torque"]),
            torqueRpm: parseRpm(s["Torque"]),
            compressionRatio: parseText(s["Taxa de compressão"]),
            bore: boreStroke.bore,
            stroke: boreStroke.stroke,
            cooling: parseCooling(engineType),
            fuelSystem: parseText(s["Alimentação"]),
            lubrication: null,
            starter: null,
            ignition: null,
            transmission: parseInteger(s["Sistema de transmissão"]),
            clutch: parseText(s["Embreagem"]),
            finalDrive: parseText(s["Transmissão final"]),
        },

        dimensions: {
            weight: parseNumber(s["Peso Líquido"]),
            dryWeight: null,
            seatHeight: parseNumber(s["Altura do assento"]),
            fuelCapacity: parseNumber(s["Capacidade do tanque (reserva)"]),
            length: dimensions.length,
            width: dimensions.width,
            height: dimensions.height,
            wheelbase: parseInteger(s["Distância entre eixos"]),
            groundClearance: parseNumber(s["Altura mínima do solo"]),
        },

        brakes: {
            front: parseText(s["Freio dianteiro"]),
            rear: parseText(s["Freio traseiro"]),
            frontDiameter: parseNumber(s["Ø do freio dianteiro"]),
            rearDiameter: parseNumber(s["Ø do freio traseiro"]),
            frontCaliper: null,
            rearCaliper: null,
            abs: s["Sistema de freios"]
                ? /\bABS\b/i.test(s["Sistema de freios"])
                : null,
        },

        suspension: {
            front: parseText(s["Suspensão dianteira"]),
            rear: parseText(s["Suspensão traseira"]),
            frontDiameter: null,
            frontTravel: parseNumber(
                s["Curso da suspensão dianteira"]
                    ?.match(/([\d.,]+)\s*mm\s*\(roda\)/i)?.[1]
            ),
            rearTravel: parseNumber(
                s["Curso da suspensão traseira"]
                    ?.match(/([\d.,]+)\s*mm\s*\(roda\)/i)?.[1]
            ),
        },

        chassis: {
            frame: parseText(s["Tipo de chassi"]),
            caster: parseNumber(s["Caster"]),
            trail: null,
            steeringAngle: null,
        },

        tires: {
            front: parseText(s["Pneu dianteiro"]),
            rear: parseText(s["Pneu traseiro"]),
        },

        technologies: motorcycle.technologies,
        features: motorcycle.features,

        rawSpecifications: motorcycle.specifications,
        source: motorcycle.source,
        checkedAt: motorcycle.checkedAt,
    };
}
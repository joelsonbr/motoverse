
import type { ScrapedMotorcycle } from "../core/types";

export interface ValidationIssue {
    severity: "error" | "warning";
    field: string;
    message: string;
}

export interface ValidationResult {
    valid: boolean;
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
}

export function validateMotorcycle(
    motorcycle: ScrapedMotorcycle
): ValidationResult {

    const issues: ValidationIssue[] = [];

    function addError(field: string, message: string) {
        issues.push({
            severity: "error",
            field,
            message,
        });
    }

    function addWarning(field: string, message: string) {
        issues.push({
            severity: "warning",
            field,
            message,
        });
    }

    // IDENTIFICAÇÃO

    if (!motorcycle.brand.trim()) {
        addError("brand", "Fabricante não informado.");
    }

    if (!motorcycle.model.trim()) {
        addError("model", "Modelo não informado.");
    }

    const currentYear = new Date().getFullYear();

    if (
        !Number.isInteger(motorcycle.year) ||
        motorcycle.year < 1900 ||
        motorcycle.year > currentYear + 2
    ) {
        addError("year", "Ano do modelo inválido.");
    }

    // PREÇO

    if (
        !Number.isFinite(motorcycle.price) ||
        motorcycle.price <= 0
    ) {
        addError("price", "Preço inválido.");
    }

    if (motorcycle.currency !== "BRL") {
        addWarning("currency", "Moeda diferente de BRL.");
    }

    if (motorcycle.includesFreight === null) {
        addWarning(
            "includesFreight",
            "Não foi possível identificar a inclusão do frete."
        );
    }

    // IMAGEM E CORES

    if (!motorcycle.image) {
        addWarning("image", "Imagem principal não encontrada.");
    }

    if (motorcycle.colors.length === 0) {
        addWarning("colors", "Nenhuma cor encontrada.");
    }

    // ESPECIFICAÇÕES

    if (Object.keys(motorcycle.specifications).length === 0) {
        addError(
            "specifications",
            "Nenhuma especificação técnica encontrada."
        );
    }

    // TECNOLOGIAS

    const technologyNames = new Set<string>();

    for (const technology of motorcycle.technologies) {

        const name = technology.name.trim().toLowerCase();

        if (technologyNames.has(name)) {
            addWarning(
                "technologies",
                `Tecnologia duplicada: ${technology.name}`
            );
        }

        technologyNames.add(name);

        if (!technology.description.trim()) {
            addWarning(
                "technologies",
                `Descrição ausente: ${technology.name}`
            );
        }

        if (
            name.includes("luzes de curva") &&
            /kipass/i.test(technology.description)
        ) {
            addWarning(
                "technologies",
                "Luzes de Curva possui descrição referente ao KIPASS."
            );
        }
    }

    // RECURSOS

    const featureNames = new Set<string>();

    for (const feature of motorcycle.features) {

        const name = feature.name.trim().toLowerCase();

        if (featureNames.has(name)) {
            addWarning(
                "features",
                `Recurso duplicado: ${feature.name}`
            );
        }

        featureNames.add(name);

        if (!feature.description.trim()) {
            addWarning(
                "features",
                `Descrição ausente: ${feature.name}`
            );
        }
    }

    // VERIFICAÇÕES ESPECÍFICAS DA KAWASAKI

    if (
        motorcycle.brand.toLowerCase() === "kawasaki" &&
        /ninja 500/i.test(motorcycle.model)
    ) {

        const rearBrake =
            motorcycle.specifications["Tipo do freio traseiro"];

        if (rearBrake && /discos duplos/i.test(rearBrake)) {
            addWarning(
                "specifications.rearBrake",
                "Quantidade de discos traseiros precisa de verificação."
            );
        }
    }

    // POSSÍVEL CONFLITO ENTRE PAINÉIS

    const hasLCD = motorcycle.features.some(feature =>
        /\bLCD\b/i.test(feature.description)
    );

    const hasTFT = motorcycle.features.some(feature =>
        /\bTFT\b/i.test(feature.description)
    );

    if (hasLCD && hasTFT) {
        addWarning(
            "features.dashboard",
            "Referências a LCD e TFT encontradas. Verificar a versão."
        );
    }

    // FONTE E DATA

    try {
        const source = new URL(motorcycle.source);

        if (source.protocol !== "https:") {
            addWarning("source", "A fonte não utiliza HTTPS.");
        }
    } catch {
        addError("source", "URL da fonte inválida.");
    }

    if (Number.isNaN(Date.parse(motorcycle.checkedAt))) {
        addError("checkedAt", "Data de coleta inválida.");
    }

    // RESULTADO

    const errors = issues.filter(
        issue => issue.severity === "error"
    );

    const warnings = issues.filter(
        issue => issue.severity === "warning"
    );

    return {
        valid: errors.length === 0,
        errors,
        warnings,
    };
}

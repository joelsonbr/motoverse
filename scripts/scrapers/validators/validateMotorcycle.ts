import type { ScrapedMotorcycle } from "../core/types.ts";

export interface ValidationIssue {
    severity: "error" | "warning";
    field: string;
    message: string;
}

interface Correction {
    field: string;
    message: string;
}

export interface ValidationResult {
    valid: boolean;
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
    corrections: Correction[];
}

const key = (value: string) =>
    value.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

const mentionsLCD = (text: string) => /\bLCD\b/i.test(text);

const mentionsTFT = (text: string) => /\bTFT\b/i.test(text);

const mentionsKipass = (text: string) => /\bKIPASS\b/i.test(text);

export function inspectKawasakiQuality(motorcycle: ScrapedMotorcycle) {
    const warnings: ValidationIssue[] = [];
    const corrections: Correction[] = [];

    const warn = (field: string, message: string) =>
        warnings.push({
            severity: "warning",
            field,
            message,
        });

    const correct = (field: string, message: string) =>
        corrections.push({
            field,
            message,
        });

    const original =
        motorcycle.specifications["Tipo do freio traseiro"] ?? null;

    let rearBrake: string | null = original;
    let features = [...motorcycle.features];
    let technologies = [...motorcycle.technologies];

    if (key(motorcycle.brand) !== "kawasaki") {
        return {
            rearBrake,
            technologies,
            features,
            warnings,
            corrections,
        };
    }

    const model = key(motorcycle.model);

    const isNinja500 =
        /^ninja 500(?: se)?(?: abs)?$/.test(model);

    const isSE2026 =
        /^ninja 500 se(?: abs)?$/.test(model) &&
        motorcycle.year === 2026;

    // FREIO TRASEIRO

    if (
        isNinja500 &&
        /discos? duplos?|dois discos/i.test(original ?? "")
    ) {
        rearBrake = null;

        warn(
            "specifications.rearBrake",
            "Freio traseiro: a ficha informa discos duplos. Tipo bloqueado para revisão; o valor anterior será preservado.",
        );
    }

    // IDENTIFICAÇÃO DA EDIÇÃO ESPECIAL

    const edition = isSE2026
        ? features.find(f =>
            /recursos da edicao especial/.test(key(f.name))
        )
        : undefined;

    // KIPASS

    const kipassFeature = features.find(f =>
        /partida de ativacao de proximidade inteligente|^kipass$/
            .test(key(f.name)) &&
        mentionsKipass(f.description)
    );

    const explicitKipass = technologies.find(t =>
        key(t.name) === "kipass" &&
        (
            mentionsKipass(t.description) ||
            /chave de presen[cç]a/i.test(t.description)
        )
    );

    const kipassEvidence = kipassFeature ?? explicitKipass;

    const incorrectLabels = technologies.filter(t =>
        /luzes de curva/.test(key(t.name)) &&
        mentionsKipass(t.description)
    );

    if (incorrectLabels.length) {
        technologies = technologies.filter(
            t => !incorrectLabels.includes(t)
        );

        if (kipassEvidence) {
            correct(
                "technologies.KIPASS",
                "Rótulo incorreto de luzes de curva descartado; KIPASS confirmado por uma entrada independente.",
            );
        } else {
            warn(
                "technologies.KIPASS",
                "Luzes de Curva possui descrição de KIPASS, sem confirmação independente. Entrada descartada.",
            );
        }
    }

    if (
        kipassEvidence &&
        (incorrectLabels.length || isSE2026)
    ) {
        technologies = technologies.filter(
            t => key(t.name) !== "kipass"
        );

        technologies.push({
            ...kipassEvidence,
            name: "KIPASS",
            description:
                "Chave de presença para destravar a direção e ativar a ignição.",
        });
    }

    // PAINEL TFT

    const tftFeature = features.find(f =>
        /instrumentacao tft/.test(key(f.name)) &&
        mentionsTFT(f.description) &&
        !mentionsLCD(f.description)
    );

    if (
        edition &&
        mentionsTFT(edition.description) &&
        tftFeature
    ) {
        const standardCockpit = features.filter(f =>
            key(f.name) === "cockpit de alta qualidade" &&
            mentionsLCD(f.description) &&
            !mentionsTFT(f.description)
        );

        if (standardCockpit.length) {
            features = features.filter(
                f => !standardCockpit.includes(f)
            );

            correct(
                "features.dashboard",
                "Cockpit LCD da versão convencional descartado; painel TFT confirmado para a SE 2026.",
            );
        }

        if (!features.some(f => mentionsLCD(f.description))) {
            const connected = /smartphone/i.test(
                tftFeature.description
            );

            const name = connected
                ? "Painel TFT com Conectividade"
                : "Painel TFT";

            technologies = technologies.filter(
                t => key(t.name) !== key(name)
            );

            technologies.push({
                ...tftFeature,
                name,
                description: connected
                    ? "Tela colorida TFT com conexão para smartphone via aplicativo."
                    : "Painel de instrumentos colorido com tecnologia TFT.",
            });
        }
    }

    // CONFLITOS NÃO RESOLVIDOS

    if (
        features.some(f => mentionsLCD(f.description)) &&
        features.some(f => mentionsTFT(f.description))
    ) {
        warn(
            "features.dashboard",
            "Conflito entre LCD e TFT ainda não resolvido. Verificar a versão.",
        );
    }

    return {
        rearBrake,
        technologies,
        features,
        warnings,
        corrections,
    };
}

export function validateMotorcycle(
    motorcycle: ScrapedMotorcycle
): ValidationResult {
    const issues: ValidationIssue[] = [];

    const addError = (field: string, message: string) =>
        issues.push({
            severity: "error",
            field,
            message,
        });

    const addWarning = (field: string, message: string) =>
        issues.push({
            severity: "warning",
            field,
            message,
        });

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
        motorcycle.brand === "Yamaha" &&
        motorcycle.price === null
    ) {
        addWarning(
            "price",
            "Preço público sugerido sem frete não confirmado; nenhum preço será substituído.",
        );
    } else if (
        motorcycle.price === null ||
        !Number.isFinite(motorcycle.price) ||
        motorcycle.price <= 0
    ) {
        addError("price", "Preço inválido.");
    }

    if (motorcycle.currency !== "BRL") {
        addWarning("currency", "Moeda diferente de BRL.");
    }

    if (
        motorcycle.includesFreight === null &&
        motorcycle.price !== null
    ) {
        addWarning(
            "includesFreight",
            "Não foi possível identificar a inclusão do frete.",
        );
    }

    // IMAGENS E CORES

    if (!motorcycle.image) {
        addWarning("image", "Imagem principal não encontrada.");
    }

    if (!motorcycle.colors.length) {
        addWarning("colors", "Nenhuma cor encontrada.");
    }

    // ESPECIFICAÇÕES

    if (!Object.keys(motorcycle.specifications).length) {
        addError(
            "specifications",
            "Nenhuma especificação técnica encontrada.",
        );
    }

    // QUALIDADE DOS DADOS

    const quality = inspectKawasakiQuality(motorcycle);

    for (const [field, items] of [
        ["technologies", quality.technologies],
        ["features", quality.features],
    ] as const) {
        const names = new Set<string>();

        for (const item of items) {
            const name = key(item.name);

            if (names.has(name)) {
                addWarning(
                    field,
                    "Entrada duplicada: " + item.name,
                );
            }

            names.add(name);

            if (!item.description.trim()) {
                addWarning(
                    field,
                    "Descrição ausente: " + item.name,
                );
            }
        }
    }

    issues.push(...quality.warnings);

    if (
        key(motorcycle.brand) !== "kawasaki" &&
        motorcycle.features.some(f =>
            mentionsLCD(f.description)
        ) &&
        motorcycle.features.some(f =>
            mentionsTFT(f.description)
        )
    ) {
        addWarning(
            "features.dashboard",
            "Referências a LCD e TFT encontradas. Verificar a versão.",
        );
    }

    // FONTE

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

    const errors = issues.filter(
        issue => issue.severity === "error"
    );

    return {
        valid: errors.length === 0,
        errors,
        warnings: issues.filter(
            issue => issue.severity === "warning"
        ),
        corrections: quality.corrections,
    };
}
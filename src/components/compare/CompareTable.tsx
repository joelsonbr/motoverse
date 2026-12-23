import { Fragment } from "react";
import { GitCompare } from "lucide-react";

import type { Motorcycle } from "../../types/motorcycle";

import {
    comparisonSections,
    formatComparisonValue,
    getHighlightedValue,
    hasDifferences,
} from "../../utils/compareMotorcycles";

interface CompareTableProps {
    motorcycles: Motorcycle[];
    onlyDifferences: boolean;
}

export default function CompareTable({
    motorcycles,
    onlyDifferences,
}: CompareTableProps) {

    if (motorcycles.length < 2) {
        return (
            <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-6 text-center">

                <GitCompare
                    size={48}
                    strokeWidth={1}
                    className="text-muted"
                />

                <h3 className="text-xl">
                    Pronto para comparar?
                </h3>

                <p className="max-w-md text-sm text-muted">
                    Selecione pelo menos duas motocicletas para
                    visualizar suas especificações lado a lado.
                </p>

            </div>
        );
    }

    const sections = comparisonSections.map((section) => ({
        ...section,
        fields: section.fields.filter((field) => {
            const values = motorcycles.map(field.getValue);

            return !onlyDifferences || hasDifferences(values);
        }),
    })).filter((section) => section.fields.length > 0);

    if (sections.length === 0) {
        return (
            <p className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted">
                Nenhuma diferença encontrada nas especificações.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">

            <table className="w-full min-w-[650px] border-collapse text-sm">

                <thead>
                    <tr className="border-b border-border bg-background">

                        <th
                            scope="col"
                            className="sticky left-0 z-10 w-44 border-r border-border bg-background p-4 text-left font-medium text-muted md:p-5"
                        >
                            Especificações
                        </th>

                        {motorcycles.map((motorcycle) => (
                            <th
                                key={motorcycle.slug}
                                scope="col"
                                className="min-w-40 border-r border-border p-4 text-left last:border-r-0 md:p-5"
                            >
                                <span className="block font-mono text-xs uppercase text-primary">
                                    {motorcycle.brand}
                                </span>

                                <span className="mt-2 block font-heading text-base">
                                    {motorcycle.model}
                                </span>
                            </th>
                        ))}

                    </tr>
                </thead>

                <tbody>

                    {sections.map((section) => (
                        <Fragment key={section.title}>

                            {/* Categoria */}
                            <tr>
                                <th
                                    colSpan={motorcycles.length + 1}
                                    className="border-y border-border bg-primary/10 px-5 py-4 text-left font-heading text-base text-primary"
                                >
                                    {section.title}
                                </th>
                            </tr>

                            {/* Especificações */}
                            {section.fields.map((field) => {

                                const values = motorcycles.map(
                                    field.getValue
                                );

                                const highlighted =
                                    getHighlightedValue(field, values);

                                return (
                                    <tr
                                        key={field.label}
                                        className="border-b border-border last:border-b-0 hover:bg-white/[0.02]"
                                    >

                                        <th
                                            scope="row"
                                            className="sticky left-0 z-10 border-r border-border bg-surface p-4 text-left text-xs font-medium text-muted md:p-5"
                                        >
                                            {field.label}
                                        </th>

                                        {values.map((value, index) => {

                                            const isHighlighted =
                                                highlighted !== null &&
                                                value === highlighted;

                                            return (
                                                <td
                                                    key={motorcycles[index].slug}
                                                    className={`border-r border-border p-4 last:border-r-0 md:p-5 ${
                                                        isHighlighted
                                                            ? "bg-green-500/5"
                                                            : ""
                                                    }`}
                                                >
                                                    <span
                                                        className={`leading-relaxed ${
                                                            isHighlighted
                                                                ? "font-semibold text-green-400"
                                                                : "text-text"
                                                        }`}
                                                    >
                                                        {formatComparisonValue(
                                                            value,
                                                            field.unit
                                                        )}
                                                    </span>
                                                </td>
                                            );
                                        })}

                                    </tr>
                                );
                            })}

                        </Fragment>
                    ))}

                </tbody>

            </table>

        </div>
    );
}
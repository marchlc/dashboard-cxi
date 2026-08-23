import type { KPIDefinition } from "../lib/kpiDefinitions";
import type { KPIResult } from "../lib/types";
import { KpiCard } from "./KpiCard";

export function CategorySection({
  id,
  title,
  subtitle,
  defs,
  results,
}: {
  id: string;
  title: string;
  subtitle: string;
  defs: KPIDefinition[];
  results: Record<string, KPIResult>;
}) {
  const available = defs.filter((d) => results[d.id]?.available).length;
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-1 mt-8 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
          {available}/{defs.length} calculados
        </span>
      </div>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {defs.map((d) => (
          <KpiCard key={d.id} def={d} result={results[d.id]} />
        ))}
      </div>
    </section>
  );
}

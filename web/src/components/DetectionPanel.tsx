import { Collapsible } from "./ui/Collapsible";
import type { DetectionSummary } from "../lib/types";

function fieldsList(fields: Record<string, string>) {
  const entries = Object.entries(fields);
  if (entries.length === 0) return <span className="text-slate-400">nenhuma coluna reconhecida</span>;
  return <span>{entries.map(([k, v]) => `${k} → ${v}`).join(", ")}</span>;
}

export function DetectionPanel({ detection }: { detection: DetectionSummary }) {
  return (
    <Collapsible title="Como o app interpretou suas colunas">
      <div className="flex flex-col gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div>
          <p className="mb-1 font-semibold text-slate-800 dark:text-slate-100">
            Negócios/funil: {detection.dealsRows} linhas
          </p>
          {fieldsList(detection.dealsFields)}
        </div>
        <div>
          <p className="mb-1 font-semibold text-slate-800 dark:text-slate-100">
            Receita recorrente: {detection.revenueRows} linhas
            {detection.revenueIsTimeseries ? " (série temporal detectada)" : ""}
          </p>
          {fieldsList(detection.revenueFields)}
        </div>
      </div>
    </Collapsible>
  );
}

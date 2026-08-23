import type { KPIDefinition } from "../lib/kpiDefinitions";
import type { KPIResult, Row } from "../lib/types";
import { Card, CardBody } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { FunnelChart } from "./charts/FunnelChart";
import { TrendChart } from "./charts/TrendChart";

const TABLE_COLUMNS: Record<string, Record<string, string>> = {
  quota_attainment: { owner: "Vendedor", won: "Vendido", quota: "Meta", attainment: "Atingimento" },
  revenue_per_rep: { owner: "Vendedor", revenue: "Receita" },
};

function ResultTable({ rows, columns }: { rows: Row[]; columns: Record<string, string> }) {
  return (
    <div className="mt-1 overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {Object.values(columns).map((label) => (
              <th key={label} className="py-1.5 pr-3 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 6).map((row, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
              {Object.keys(columns).map((key) => (
                <td key={key} className="py-1.5 pr-3 text-slate-700 dark:text-slate-300">
                  {String(row[key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KpiCard({ def, result }: { def: KPIDefinition; result: KPIResult }) {
  const cols = TABLE_COLUMNS[def.id];

  return (
    <Card className="flex h-full flex-col">
      <CardBody className="flex flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{def.name}</span>
          <Badge tone={result.available ? "success" : "neutral"}>{result.available ? "OK" : "sem dados"}</Badge>
        </div>

        {result.available ? (
          <>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{result.display}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{def.description}</p>
            {result.note && <p className="text-xs italic text-amber-600 dark:text-amber-400">{result.note}</p>}
            {result.chart?.type === "funnel" && <FunnelChart spec={result.chart} />}
            {result.chart?.type === "trend" && <TrendChart spec={result.chart} valueLabel={def.name} />}
            {!result.chart && result.table && cols && <ResultTable rows={result.table} columns={cols} />}
          </>
        ) : (
          <>
            <Badge tone="muted" className="w-fit">
              Dado insuficiente
            </Badge>
            <p className="text-xs text-slate-600 dark:text-slate-300">{def.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Fórmula: {def.formula}</p>
            <p className="text-xs text-red-600 dark:text-red-400">{result.reason}</p>
          </>
        )}
      </CardBody>
    </Card>
  );
}

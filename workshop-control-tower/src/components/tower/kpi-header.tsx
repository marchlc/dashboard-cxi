"use client";

import { useMemo } from "react";
import { AlarmClock, CheckCircle2, Clock3, Wrench } from "lucide-react";
import type { ServiceOrder } from "@/lib/types";
import { computeSla } from "@/lib/sla";

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: typeof Wrench;
  label: string;
  value: string;
  sub?: string;
  tone: "slate" | "emerald" | "amber" | "red";
}) {
  const toneClasses: Record<typeof tone, string> = {
    slate: "bg-slate-900 text-white",
    emerald: "bg-emerald-600 text-white",
    amber: "bg-amber-500 text-white",
    red: "bg-red-600 text-white",
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-xl font-semibold text-slate-900">{value}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}

export default function KpiHeader({ orders }: { orders: ServiceOrder[] }) {
  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== "delivered" && o.status !== "scheduled");
    const late = active.filter((o) => computeSla(o).state === "late").length;
    const atRisk = active.filter((o) => computeSla(o).state === "at_risk").length;
    const deliveredToday = orders.filter((o) => o.status === "delivered");
    const onTimeDelivered = deliveredToday.filter((o) => computeSla(o).state === "on_track").length;
    const onTimePct = deliveredToday.length
      ? Math.round((onTimeDelivered / deliveredToday.length) * 100)
      : 100;
    const cycleMinutes = deliveredToday.length
      ? Math.round(
          deliveredToday.reduce((sum, o) => sum + (computeSla(o).elapsedMinutes ?? 0), 0) /
            deliveredToday.length
        )
      : 0;

    return { activeCount: active.length, late, atRisk, onTimePct, cycleMinutes };
  }, [orders]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <KpiCard icon={Wrench} label="OS Ativas" value={String(stats.activeCount)} sub="em andamento na oficina" tone="slate" />
      <KpiCard
        icon={CheckCircle2}
        label="No Prazo (Hoje)"
        value={`${stats.onTimePct}%`}
        sub="OS entregues dentro do estimado"
        tone="emerald"
      />
      <KpiCard
        icon={AlarmClock}
        label="Em Risco / Atrasadas"
        value={`${stats.atRisk} / ${stats.late}`}
        sub="ação recomendada"
        tone={stats.late > 0 ? "red" : "amber"}
      />
      <KpiCard
        icon={Clock3}
        label="Tempo Médio de Ciclo"
        value={stats.cycleMinutes ? `${Math.round(stats.cycleMinutes / 60)}h ${stats.cycleMinutes % 60}min` : "—"}
        sub="check-in até entrega"
        tone="slate"
      />
    </div>
  );
}

"use client";

import { useMemo } from "react";
import { AlarmClock, CheckCircle2, Clock3, Wrench } from "lucide-react";
import type { ServiceOrder } from "@/lib/types";
import { computeSla } from "@/lib/sla";

type Tone = "brand" | "success" | "caution" | "alert";

const TONE_CLASSES: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-600",
  success: "bg-success-50 text-success-600",
  caution: "bg-caution-50 text-caution-600",
  alert: "bg-alert-50 text-alert-600",
};

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Wrench;
  label: string;
  value: string;
  hint?: string;
  tone: Tone;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-line bg-surface p-4 shadow-sm">
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TONE_CLASSES[tone]}`}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
        <p className="text-xl font-semibold text-ink">{value}</p>
        {hint && <p className="text-xs text-ink-faint">{hint}</p>}
      </div>
    </div>
  );
}

export default function KpiHeader({ orders }: { orders: ServiceOrder[] }) {
  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== "delivered" && o.status !== "scheduled");
    const late = active.filter((o) => computeSla(o).state === "late").length;
    const atRisk = active.filter((o) => computeSla(o).state === "at_risk").length;

    const delivered = orders.filter((o) => o.status === "delivered");
    const onTime = delivered.filter((o) => computeSla(o).state === "on_track").length;
    const onTimePct = delivered.length ? Math.round((onTime / delivered.length) * 100) : 100;
    const cycleMinutes = delivered.length
      ? Math.round(
          delivered.reduce((sum, o) => sum + (computeSla(o).elapsedMinutes ?? 0), 0) / delivered.length
        )
      : 0;

    return { activeCount: active.length, late, atRisk, onTimePct, cycleMinutes };
  }, [orders]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <KpiCard
        icon={Wrench}
        label="Open orders"
        value={String(stats.activeCount)}
        hint="in the shop right now"
        tone="brand"
      />
      <KpiCard
        icon={CheckCircle2}
        label="On time"
        value={`${stats.onTimePct}%`}
        hint="delivered within the estimate"
        tone="success"
      />
      <KpiCard
        icon={AlarmClock}
        label="At risk / late"
        value={`${stats.atRisk} / ${stats.late}`}
        hint="needs a look"
        tone={stats.late > 0 ? "alert" : "caution"}
      />
      <KpiCard
        icon={Clock3}
        label="Average cycle"
        value={
          stats.cycleMinutes
            ? `${Math.floor(stats.cycleMinutes / 60)}h ${stats.cycleMinutes % 60}m`
            : "—"
        }
        hint="check-in to delivery"
        tone="brand"
      />
    </div>
  );
}

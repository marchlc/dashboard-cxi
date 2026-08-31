import type { ServiceOrder } from "./types";

export type SlaState = "on_track" | "at_risk" | "late" | "idle";

export interface SlaInfo {
  state: SlaState;
  elapsedMinutes: number | null;
  remainingMinutes: number | null;
  progressPct: number | null;
}

export function computeSla(order: ServiceOrder, now: number = Date.now()): SlaInfo {
  if (!order.checkInAt || order.status === "scheduled") {
    return { state: "idle", elapsedMinutes: null, remainingMinutes: null, progressPct: null };
  }
  const start = new Date(order.checkInAt).getTime();
  const end = order.completedAt ? new Date(order.completedAt).getTime() : now;
  const elapsedMinutes = Math.max(0, Math.round((end - start) / 60_000));
  const remainingMinutes = order.estimatedMinutes - elapsedMinutes;
  const progressPct = Math.min(150, Math.round((elapsedMinutes / order.estimatedMinutes) * 100));

  if (order.status === "delivered" || order.status === "ready_for_pickup") {
    const state: SlaState = elapsedMinutes <= order.estimatedMinutes ? "on_track" : "late";
    return { state, elapsedMinutes, remainingMinutes, progressPct };
  }

  let state: SlaState = "on_track";
  if (remainingMinutes < 0) state = "late";
  else if (remainingMinutes <= order.estimatedMinutes * 0.15) state = "at_risk";

  return { state, elapsedMinutes, remainingMinutes, progressPct };
}

export function formatMinutes(mins: number | null): string {
  if (mins == null) return "—";
  const abs = Math.abs(mins);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const sign = mins < 0 ? "-" : "";
  if (h === 0) return `${sign}${m}min`;
  return `${sign}${h}h${m > 0 ? ` ${m}min` : ""}`;
}

export const SLA_COLORS: Record<SlaState, { bg: string; text: string; dot: string; label: string }> = {
  on_track: { bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500", label: "No prazo" },
  at_risk: { bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500", label: "Em risco" },
  late: { bg: "bg-red-50 dark:bg-red-500/10", text: "text-red-700 dark:text-red-400", dot: "bg-red-500", label: "Atrasado" },
  idle: { bg: "bg-slate-100 dark:bg-slate-500/10", text: "text-slate-600 dark:text-slate-400", dot: "bg-slate-400", label: "Aguardando" },
};

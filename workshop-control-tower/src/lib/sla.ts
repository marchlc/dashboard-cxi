import type { ServiceOrder } from "./types";

export type SlaState = "on_track" | "at_risk" | "late" | "waiting";

export interface SlaInfo {
  state: SlaState;
  elapsedMinutes: number | null;
  remainingMinutes: number | null;
  progressPct: number | null;
}

export function computeSla(order: ServiceOrder, now: number = Date.now()): SlaInfo {
  if (!order.checkedInAt || order.status === "scheduled") {
    return { state: "waiting", elapsedMinutes: null, remainingMinutes: null, progressPct: null };
  }

  const start = new Date(order.checkedInAt).getTime();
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

export function formatMinutes(minutes: number | null): string {
  if (minutes == null) return "—";
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  const sign = minutes < 0 ? "-" : "";
  if (hours === 0) return `${sign}${rest}m`;
  return `${sign}${hours}h${rest > 0 ? ` ${rest}m` : ""}`;
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export const SLA_STYLES: Record<SlaState, { bg: string; text: string; dot: string; label: string }> = {
  on_track: { bg: "bg-success-50", text: "text-success-700", dot: "bg-success-600", label: "On time" },
  at_risk: { bg: "bg-caution-50", text: "text-caution-700", dot: "bg-caution-600", label: "At risk" },
  late: { bg: "bg-alert-50", text: "text-alert-700", dot: "bg-alert-600", label: "Late" },
  waiting: { bg: "bg-brand-50", text: "text-ink-soft", dot: "bg-ink-faint", label: "Not started" },
};

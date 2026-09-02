"use client";

import clsx from "clsx";
import { STATUS_FLOW } from "@/lib/status";
import type { OrderStatus, ServiceOrder } from "@/lib/types";

export default function StageFunnel({
  orders,
  activeFilter,
  onSelect,
}: {
  orders: ServiceOrder[];
  activeFilter: OrderStatus | "all";
  onSelect: (status: OrderStatus | "all") => void;
}) {
  const counts = STATUS_FLOW.reduce<Record<string, number>>((acc, step) => {
    acc[step.key] = orders.filter((o) => o.status === step.key).length;
    return acc;
  }, {});

  const chipClass = (selected: boolean) =>
    clsx(
      "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
      selected
        ? "bg-brand-600 text-white"
        : "bg-canvas text-ink-soft hover:bg-brand-50 hover:text-brand-700"
    );

  return (
    <div className="flex flex-wrap items-center gap-2 overflow-x-auto rounded-xl border border-line bg-surface p-3 shadow-sm">
      <button onClick={() => onSelect("all")} className={chipClass(activeFilter === "all")}>
        All ({orders.length})
      </button>
      {STATUS_FLOW.map((step) => (
        <button
          key={step.key}
          onClick={() => onSelect(step.key)}
          className={chipClass(activeFilter === step.key)}
        >
          {step.label} ({counts[step.key] ?? 0})
        </button>
      ))}
    </div>
  );
}

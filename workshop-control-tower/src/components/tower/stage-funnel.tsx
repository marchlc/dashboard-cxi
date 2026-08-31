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
  const counts = STATUS_FLOW.reduce<Record<string, number>>((acc, s) => {
    acc[s.key] = orders.filter((o) => o.status === s.key).length;
    return acc;
  }, {});

  return (
    <div className="flex flex-wrap items-center gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <button
        onClick={() => onSelect("all")}
        className={clsx(
          "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
          activeFilter === "all"
            ? "bg-slate-900 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
        )}
      >
        Todas ({orders.length})
      </button>
      {STATUS_FLOW.map((s) => (
        <button
          key={s.key}
          onClick={() => onSelect(s.key)}
          className={clsx(
            "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
            activeFilter === s.key
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          )}
        >
          {s.label} ({counts[s.key] ?? 0})
        </button>
      ))}
    </div>
  );
}

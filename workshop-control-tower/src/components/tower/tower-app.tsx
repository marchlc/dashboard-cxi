"use client";

import { useMemo, useState, useTransition } from "react";
import { RefreshCcw } from "lucide-react";
import KpiHeader from "@/components/tower/kpi-header";
import StageFunnel from "@/components/tower/stage-funnel";
import OrderTable from "@/components/tower/order-table";
import OrderDrawer from "@/components/tower/order-drawer";
import { resetSampleDataAction } from "@/server/actions";
import type { OrderStatus, ServiceOrder, Technician } from "@/lib/types";

export default function TowerApp({
  initialOrders,
  technicians,
  dealershipName,
}: {
  initialOrders: ServiceOrder[];
  technicians: Technician[];
  dealershipName: string;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isResetting, startReset] = useTransition();

  const visibleOrders = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const selected = orders.find((o) => o.id === selectedId);

  function updateOrder(updated: ServiceOrder) {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  }

  function resetSampleData() {
    startReset(async () => {
      await resetSampleDataAction();
      window.location.reload();
    });
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Service control tower</h1>
          <p className="text-sm text-ink-soft">
            {dealershipName
              ? `Live view of every repair order at ${dealershipName}.`
              : "Live view of every repair order in the shop."}
          </p>
        </div>
        <button
          onClick={resetSampleData}
          disabled={isResetting}
          className="flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-medium text-ink-soft hover:bg-canvas disabled:opacity-60"
        >
          <RefreshCcw size={13} />
          {isResetting ? "Resetting…" : "Reset sample data"}
        </button>
      </div>

      <KpiHeader orders={orders} />
      <StageFunnel orders={orders} activeFilter={filter} onSelect={setFilter} />
      <OrderTable
        orders={visibleOrders}
        technicians={technicians}
        onOpen={(order) => setSelectedId(order.id)}
      />

      {selected && (
        <OrderDrawer
          order={selected}
          technicians={technicians}
          onClose={() => setSelectedId(null)}
          onUpdate={updateOrder}
        />
      )}
    </div>
  );
}

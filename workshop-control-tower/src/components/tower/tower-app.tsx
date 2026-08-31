"use client";

import { useMemo, useState, useTransition } from "react";
import { RefreshCcw } from "lucide-react";
import KpiHeader from "@/components/tower/kpi-header";
import StageFunnel from "@/components/tower/stage-funnel";
import OrderTable from "@/components/tower/order-table";
import OrderDrawer from "@/components/tower/order-drawer";
import { resetDemoAction } from "@/server/actions";
import type { OrderStatus, ServiceOrder, Technician } from "@/lib/types";

export default function TowerApp({
  initialOrders,
  technicians,
}: {
  initialOrders: ServiceOrder[];
  technicians: Technician[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isResetting, startReset] = useTransition();

  const filtered = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const selected = orders.find((o) => o.id === selectedId);

  function updateOrder(updated: ServiceOrder) {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  }

  function handleReset() {
    startReset(async () => {
      await resetDemoAction();
      window.location.reload();
    });
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Torre de Controle — Pós-Vendas</h1>
          <p className="text-sm text-slate-500">
            Visão em tempo real de todas as ordens de serviço da oficina.
          </p>
        </div>
        <button
          onClick={handleReset}
          disabled={isResetting}
          className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCcw size={13} />
          {isResetting ? "Reiniciando…" : "Reiniciar dados de demonstração"}
        </button>
      </div>

      <KpiHeader orders={orders} />
      <StageFunnel orders={orders} activeFilter={filter} onSelect={setFilter} />
      <OrderTable orders={filtered} technicians={technicians} onOpen={(o) => setSelectedId(o.id)} />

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

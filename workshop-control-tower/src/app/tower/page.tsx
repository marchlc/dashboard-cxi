"use client";

import { useMemo, useState } from "react";
import { RefreshCcw } from "lucide-react";
import KpiHeader from "@/components/tower/kpi-header";
import StageFunnel from "@/components/tower/stage-funnel";
import OrderTable from "@/components/tower/order-table";
import OrderDrawer from "@/components/tower/order-drawer";
import { useWorkshopStore } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";
import type { OrderStatus, ServiceOrder } from "@/lib/types";

export default function TowerPage() {
  const hydrated = useHydrated();
  const orders = useWorkshopStore((s) => s.orders);
  const technicians = useWorkshopStore((s) => s.technicians);
  const resetDemo = useWorkshopStore((s) => s.resetDemo);

  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  const selected: ServiceOrder | undefined = orders.find((o) => o.id === selectedId);

  if (!hydrated) {
    return (
      <div className="mx-auto flex max-w-7xl flex-1 items-center justify-center px-4 py-16 text-slate-400">
        Carregando torre de controle…
      </div>
    );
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
          onClick={resetDemo}
          className="flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCcw size={13} />
          Reiniciar dados de demonstração
        </button>
      </div>

      <KpiHeader orders={orders} />
      <StageFunnel orders={orders} activeFilter={filter} onSelect={setFilter} />
      <OrderTable orders={filtered} technicians={technicians} onOpen={(o) => setSelectedId(o.id)} />

      {selected && <OrderDrawer order={selected} onClose={() => setSelectedId(null)} />}
    </div>
  );
}

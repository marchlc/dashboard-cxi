"use client";

import { AlertTriangle } from "lucide-react";
import SlaBadge from "@/components/sla-badge";
import { computeSla } from "@/lib/sla";
import { statusLabel } from "@/lib/status";
import type { ServiceOrder, Technician } from "@/lib/types";

function technicianName(technicians: Technician[], id: string | null) {
  if (!id) return "Não atribuído";
  return technicians.find((t) => t.id === id)?.name ?? "—";
}

export default function OrderTable({
  orders,
  technicians,
  onOpen,
}: {
  orders: ServiceOrder[];
  technicians: Technician[];
  onOpen: (order: ServiceOrder) => void;
}) {
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        Nenhuma ordem de serviço nesta etapa.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <th className="px-4 py-3 font-medium">OS</th>
            <th className="px-4 py-3 font-medium">Cliente / Veículo</th>
            <th className="px-4 py-3 font-medium">Tipo de Serviço</th>
            <th className="px-4 py-3 font-medium">Técnico</th>
            <th className="px-4 py-3 font-medium">Etapa</th>
            <th className="px-4 py-3 font-medium">SLA</th>
            <th className="px-4 py-3 font-medium">Pagamento</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const sla = computeSla(order);
            return (
              <tr
                key={order.id}
                onClick={() => onOpen(order)}
                className="cursor-pointer border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50"
              >
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    {order.priority === "urgent" && (
                      <AlertTriangle size={14} className="text-red-500" />
                    )}
                    {order.roNumber}
                  </div>
                  <div className="text-xs text-slate-400">{order.dmsSourceId}</div>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="font-medium text-slate-800">{order.customer.name}</div>
                  <div className="text-xs text-slate-500">
                    {order.vehicle.year} {order.vehicle.make} {order.vehicle.model} · {order.vehicle.plate}
                  </div>
                </td>
                <td className="px-4 py-3 align-top text-slate-700">{order.serviceType}</td>
                <td className="px-4 py-3 align-top text-slate-700">
                  {technicianName(technicians, order.technicianId)}
                </td>
                <td className="px-4 py-3 align-top text-slate-700">{statusLabel(order.status)}</td>
                <td className="px-4 py-3 align-top">
                  <SlaBadge sla={sla} />
                </td>
                <td className="px-4 py-3 align-top">
                  {order.paymentStatus === "paid" && (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                      Pago
                    </span>
                  )}
                  {order.paymentStatus === "pending" && (
                    <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                      Pendente
                    </span>
                  )}
                  {order.paymentStatus === "not_sent" && (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">
                      —
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

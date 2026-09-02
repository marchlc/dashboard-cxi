"use client";

import { AlertTriangle } from "lucide-react";
import SlaBadge from "@/components/sla-badge";
import { computeSla } from "@/lib/sla";
import { statusLabel } from "@/lib/status";
import type { ServiceOrder, Technician } from "@/lib/types";

function technicianName(technicians: Technician[], id: string | null) {
  if (!id) return "Unassigned";
  return technicians.find((t) => t.id === id)?.name ?? "—";
}

const PAYMENT_BADGES: Record<ServiceOrder["paymentStatus"], { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-success-50 text-success-700" },
  pending: { label: "Awaiting payment", className: "bg-caution-50 text-caution-700" },
  not_sent: { label: "—", className: "bg-canvas text-ink-faint" },
};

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
      <div className="rounded-xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-ink-soft">
        No repair orders in this stage.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-sm">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-surface-soft text-xs uppercase tracking-wide text-ink-faint">
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Customer / Vehicle</th>
            <th className="px-4 py-3 font-medium">Service</th>
            <th className="px-4 py-3 font-medium">Technician</th>
            <th className="px-4 py-3 font-medium">Stage</th>
            <th className="px-4 py-3 font-medium">Promised time</th>
            <th className="px-4 py-3 font-medium">Payment</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const sla = computeSla(order);
            const payment = PAYMENT_BADGES[order.paymentStatus];
            return (
              <tr
                key={order.id}
                onClick={() => onOpen(order)}
                className="cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-brand-50/50"
              >
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-1.5 font-semibold text-ink">
                    {order.priority === "urgent" && (
                      <AlertTriangle size={14} className="text-alert-600" />
                    )}
                    {order.orderNumber}
                  </div>
                  <div className="text-xs text-ink-faint">{order.dmsSourceId}</div>
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="font-medium text-ink">{order.customer.name}</div>
                  <div className="text-xs text-ink-soft">
                    {order.vehicle.year} {order.vehicle.make} {order.vehicle.model} ·{" "}
                    {order.vehicle.plate}
                  </div>
                </td>
                <td className="px-4 py-3 align-top text-ink-soft">{order.serviceType}</td>
                <td className="px-4 py-3 align-top text-ink-soft">
                  {technicianName(technicians, order.technicianId)}
                </td>
                <td className="px-4 py-3 align-top text-ink-soft">{statusLabel(order.status)}</td>
                <td className="px-4 py-3 align-top">
                  <SlaBadge sla={sla} />
                </td>
                <td className="px-4 py-3 align-top">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${payment.className}`}
                  >
                    {payment.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

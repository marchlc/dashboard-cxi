"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, X } from "lucide-react";
import SlaBadge from "@/components/sla-badge";
import {
  advanceStatusAction,
  assignTechnicianAction,
  confirmPaymentAction,
  sendPaymentLinkAction,
} from "@/server/actions";
import { computeSla, formatCurrency, formatMinutes } from "@/lib/sla";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { ServiceOrder, Technician } from "@/lib/types";

const PAYMENT_LABELS: Record<ServiceOrder["paymentStatus"], string> = {
  not_sent: "No payment link sent yet",
  pending: "Payment link sent — awaiting the customer",
  paid: "Paid",
};

export default function OrderDrawer({
  order,
  technicians,
  onClose,
  onUpdate,
}: {
  order: ServiceOrder;
  technicians: Technician[];
  onClose: () => void;
  onUpdate: (order: ServiceOrder) => void;
}) {
  const [isPending, startTransition] = useTransition();

  const sla = computeSla(order);
  const index = statusIndex(order.status);
  const nextStep = STATUS_FLOW[index + 1];
  const isFinalStage = index === STATUS_FLOW.length - 1;

  function run(action: () => Promise<ServiceOrder>) {
    startTransition(async () => {
      onUpdate(await action());
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/25" />

      <div className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-surface shadow-2xl">
        <div className="flex items-start justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">{order.orderNumber}</h2>
            <p className="text-sm text-ink-soft">
              {order.vehicle.year} {order.vehicle.make} {order.vehicle.model} · {order.vehicle.plate}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint hover:bg-canvas hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 px-5 py-5">
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Stage</h3>
              <SlaBadge sla={sla} />
            </div>
            <ol className="space-y-2">
              {STATUS_FLOW.map((step, i) => {
                const done = i <= index;
                return (
                  <li key={step.key} className="flex items-center gap-2.5 text-sm">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${done ? "bg-brand-600" : "bg-line-strong"}`}
                    />
                    <span className={done ? "text-ink" : "text-ink-faint"}>{step.label}</span>
                  </li>
                );
              })}
            </ol>
            {!isFinalStage && (
              <button
                onClick={() => run(() => advanceStatusAction(order.id))}
                disabled={isPending}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                Move to &quot;{nextStep.label}&quot;
                <ArrowRight size={15} />
              </button>
            )}
          </section>

          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Time
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-canvas p-3.5">
                <p className="text-xs text-ink-faint">Promised</p>
                <p className="font-semibold text-ink">{formatMinutes(order.estimatedMinutes)}</p>
              </div>
              <div className="rounded-lg bg-canvas p-3.5">
                <p className="text-xs text-ink-faint">Actual so far</p>
                <p className="font-semibold text-ink">{formatMinutes(sla.elapsedMinutes)}</p>
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Assigned technician
            </h3>
            <select
              value={order.technicianId ?? ""}
              onChange={(e) => run(() => assignTechnicianAction(order.id, e.target.value))}
              disabled={isPending}
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand-400 focus:outline-none disabled:opacity-60"
            >
              <option value="" disabled>
                Choose a technician
              </option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id} disabled={!technician.available}>
                  {technician.name} — {technician.specialty}
                  {!technician.available ? " (unavailable)" : ""}
                </option>
              ))}
            </select>
          </section>

          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Line items
            </h3>
            <ul className="divide-y divide-line rounded-lg border border-line">
              {order.laborLines.map((line) => (
                <li key={line.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                  <span className="text-ink-soft">{line.description}</span>
                  <span className="text-xs text-ink-faint">
                    {formatMinutes(line.estimatedMinutes)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Customer
            </h3>
            <div className="rounded-lg bg-canvas p-3.5 text-sm">
              <p className="font-medium text-ink">{order.customer.name}</p>
              <p className="text-ink-soft">{order.customer.phone}</p>
              <p className="text-ink-soft">{order.customer.email}</p>
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">
              Payment
            </h3>
            <div className="flex items-center justify-between gap-3 rounded-lg bg-canvas p-3.5 text-sm">
              <div>
                <p className="font-semibold text-ink">{formatCurrency(order.totalAmount)}</p>
                <p className="text-xs text-ink-faint">{PAYMENT_LABELS[order.paymentStatus]}</p>
              </div>
              {order.paymentStatus === "not_sent" && (
                <button
                  onClick={() => run(() => sendPaymentLinkAction(order.id))}
                  disabled={isPending}
                  className="shrink-0 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  Send payment link
                </button>
              )}
              {order.paymentStatus === "pending" && (
                <button
                  onClick={() => run(() => confirmPaymentAction(order.id))}
                  disabled={isPending}
                  className="shrink-0 rounded-lg bg-success-600 px-3 py-2 text-xs font-semibold text-white hover:bg-success-700 disabled:opacity-60"
                >
                  Mark as paid
                </button>
              )}
            </div>
          </section>

          <div>
            <Link
              href={`/portal?order=${encodeURIComponent(order.orderNumber)}`}
              target="_blank"
              className="flex items-center justify-center gap-2 rounded-lg border border-line-strong px-4 py-2.5 text-sm font-medium text-ink hover:bg-canvas"
            >
              Try the customer portal
              <ExternalLink size={14} />
            </Link>
            <p className="mt-2 text-center text-xs text-ink-faint">
              The portal asks for the last 4 digits of the customer&apos;s phone (
              {order.customer.phone.slice(-4)}) — the same check a real customer goes through.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

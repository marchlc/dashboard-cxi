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
import { computeSla, formatMinutes } from "@/lib/sla";
import { STATUS_FLOW, statusIndex } from "@/lib/status";
import type { ServiceOrder, Technician } from "@/lib/types";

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
  const idx = statusIndex(order.status);
  const nextStep = STATUS_FLOW[idx + 1];
  const isFinal = idx === STATUS_FLOW.length - 1;

  function run(action: () => Promise<ServiceOrder>) {
    startTransition(async () => {
      const updated = await action();
      onUpdate(updated);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40"
      />
      <div className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{order.roNumber}</h2>
            <p className="text-sm text-slate-500">
              {order.vehicle.year} {order.vehicle.make} {order.vehicle.model} · {order.vehicle.plate}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 px-5 py-5">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status</h3>
              <SlaBadge sla={sla} />
            </div>
            <ol className="space-y-2">
              {STATUS_FLOW.map((step, i) => {
                const done = i <= idx;
                return (
                  <li key={step.key} className="flex items-center gap-2 text-sm">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        done ? "bg-slate-900" : "bg-slate-200"
                      }`}
                    />
                    <span className={done ? "text-slate-800" : "text-slate-400"}>{step.label}</span>
                  </li>
                );
              })}
            </ol>
            {!isFinal && (
              <button
                onClick={() => run(() => advanceStatusAction(order.id))}
                disabled={isPending}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                Avançar para &quot;{nextStep.label}&quot;
                <ArrowRight size={15} />
              </button>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Tempo</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Estimado</p>
                <p className="font-semibold text-slate-800">{formatMinutes(order.estimatedMinutes)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Realizado até agora</p>
                <p className="font-semibold text-slate-800">{formatMinutes(sla.elapsedMinutes)}</p>
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Técnico Responsável</h3>
            <select
              value={order.technicianId ?? ""}
              onChange={(e) => run(() => assignTechnicianAction(order.id, e.target.value))}
              disabled={isPending}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
            >
              <option value="" disabled>
                Selecionar técnico
              </option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id} disabled={!t.active}>
                  {t.name} — {t.specialty}
                  {!t.active ? " (indisponível)" : ""}
                </option>
              ))}
            </select>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Itens da OS</h3>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {order.laborLines.map((line) => (
                <li key={line.id} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-slate-700">{line.description}</span>
                  <span className="text-xs text-slate-500">{formatMinutes(line.estimatedMinutes)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Cliente</h3>
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-medium text-slate-800">{order.customer.name}</p>
              <p className="text-slate-500">{order.customer.phone}</p>
              <p className="text-slate-500">{order.customer.email}</p>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Pagamento</h3>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
              <div>
                <p className="font-semibold text-slate-800">
                  {order.totalAmount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </p>
                <p className="text-xs text-slate-500 capitalize">{order.paymentStatus.replace("_", " ")}</p>
              </div>
              {order.paymentStatus === "not_sent" && (
                <button
                  onClick={() => run(() => sendPaymentLinkAction(order.id))}
                  disabled={isPending}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  Enviar link de pagamento
                </button>
              )}
              {order.paymentStatus === "pending" && (
                <button
                  onClick={() => run(() => confirmPaymentAction(order.id))}
                  disabled={isPending}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  Simular pagamento confirmado
                </button>
              )}
            </div>
          </section>

          <Link
            href={`/portal?ro=${encodeURIComponent(order.roNumber)}`}
            target="_blank"
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Testar o portal do cliente
            <ExternalLink size={14} />
          </Link>
          <p className="text-center text-[11px] text-slate-400">
            O portal exige os 4 últimos dígitos do telefone do cliente ({order.customer.phone.slice(-4)}) —
            a mesma verificação que o cliente real precisa passar.
          </p>
        </div>
      </div>
    </div>
  );
}

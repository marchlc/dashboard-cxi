"use client";

import { use } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PaymentCard from "@/components/portal/payment-card";
import RideCard from "@/components/portal/ride-card";
import StatusTimeline from "@/components/portal/status-timeline";
import { useWorkshopStore } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";
import { customerStatusLabel } from "@/lib/status";
import { formatMinutes } from "@/lib/sla";

export default function PortalOrderPage({ params }: PageProps<"/portal/[ro]">) {
  const { ro } = use(params);
  const hydrated = useHydrated();
  const orders = useWorkshopStore((s) => s.orders);
  const order = orders.find((o) => o.roNumber.toUpperCase() === decodeURIComponent(ro).toUpperCase());

  if (!hydrated) {
    return (
      <div className="mx-auto flex max-w-md flex-1 items-center justify-center px-4 py-16 text-slate-400">
        Carregando…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800">Ordem de serviço não encontrada</p>
        <Link href="/portal" className="mt-3 text-sm font-medium text-slate-600 underline">
          Voltar para a consulta
        </Link>
      </div>
    );
  }

  const isReady = order.status === "ready_for_pickup" || order.status === "delivered";
  const isWaiting = ["checked_in", "diagnosis", "awaiting_approval", "in_repair", "quality_check"].includes(
    order.status
  );
  const promisedTime = order.promisedAt
    ? new Date(order.promisedAt).toLocaleString("pt-BR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })
    : null;

  return (
    <div className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <Link href="/portal" className="mb-4 flex items-center gap-1 text-xs font-medium text-slate-500">
        <ChevronLeft size={14} />
        Nova consulta
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Ordem de Serviço</p>
            <p className="text-lg font-semibold text-slate-900">{order.roNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Veículo</p>
            <p className="text-sm font-semibold text-slate-800">
              {order.vehicle.make} {order.vehicle.model}
            </p>
            <p className="text-xs text-slate-500">{order.vehicle.plate}</p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-slate-900 p-4 text-white">
          <p className="text-xs uppercase tracking-wide text-slate-300">Status atual</p>
          <p className="text-xl font-semibold">{customerStatusLabel(order.status)}</p>
          {promisedTime && !isReady && (
            <p className="mt-1 text-xs text-slate-300">Previsão de conclusão: {promisedTime}</p>
          )}
          {isReady && (
            <p className="mt-1 text-xs text-emerald-300">Seu veículo está pronto para retirada 🎉</p>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="mb-4 text-sm font-semibold text-slate-900">Linha do tempo</p>
        <StatusTimeline status={order.status} />
      </div>

      {isWaiting && (
        <div className="mt-4">
          <RideCard order={order} />
        </div>
      )}

      <div className="mt-4">
        <PaymentCard order={order} />
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 shadow-sm">
        Tempo estimado total do serviço: {formatMinutes(order.estimatedMinutes)} · Consultor: {order.advisor}
      </div>
    </div>
  );
}

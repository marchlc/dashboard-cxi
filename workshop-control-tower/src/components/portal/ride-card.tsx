"use client";

import { useState, useTransition } from "react";
import { Car, MapPin } from "lucide-react";
import { requestRideAction } from "@/server/actions";
import type { CustomerOrderView } from "@/lib/types";

export default function RideCard({ order }: { order: CustomerOrderView }) {
  const [rideRequestedAt, setRideRequestedAt] = useState(order.rideRequestedAt);
  const [isPending, startTransition] = useTransition();

  function handleRequest() {
    startTransition(async () => {
      const updated = await requestRideAction(order.roNumber);
      setRideRequestedAt(updated.rideRequestedAt);
    });
  }

  if (rideRequestedAt) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
            <Car size={20} />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">Corrida a caminho</p>
            <p className="text-xs text-slate-500">Motorista João P. · Onix Prata · chega em 4 min</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-500">
          <MapPin size={14} />
          Embarque na entrada da concessionária
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-slate-900">Precisa de uma carona?</p>
      <p className="mt-1 text-xs text-slate-500">
        Enquanto seu veículo está em serviço, peça uma corrida para ir aonde precisar.
      </p>
      <button
        onClick={handleRequest}
        disabled={isPending}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
      >
        <Car size={16} />
        {isPending ? "Solicitando…" : "Solicitar corrida"}
      </button>
    </div>
  );
}

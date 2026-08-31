"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Smartphone } from "lucide-react";
import { useWorkshopStore } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";

export default function PortalLookupPage() {
  const hydrated = useHydrated();
  const orders = useWorkshopStore((s) => s.orders);
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const query = value.trim().toUpperCase();
    const match = orders.find(
      (o) => o.roNumber.toUpperCase() === query || o.roNumber.toUpperCase() === `RO-${query}`
    );
    if (!match) {
      setError("Não encontramos essa ordem de serviço. Confira o número e tente novamente.");
      return;
    }
    router.push(`/portal/${match.roNumber}`);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
        <Smartphone size={26} />
      </div>
      <h1 className="text-center text-2xl font-semibold text-slate-900">Acompanhe seu serviço</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        Digite o número da sua ordem de serviço para ver o status em tempo real.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 w-full space-y-3">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ex: RO-10234"
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-base tracking-wide shadow-sm focus:border-slate-500 focus:outline-none"
        />
        {error && <p className="text-center text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Search size={16} />
          Consultar status
        </button>
      </form>

      {hydrated && orders.length > 0 && (
        <div className="mt-8 w-full rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400">
          Demonstração: experimente{" "}
          <button
            className="font-semibold text-slate-600 underline"
            onClick={() => router.push(`/portal/${orders[7].roNumber}`)}
          >
            {orders[7].roNumber}
          </button>
        </div>
      )}
    </div>
  );
}

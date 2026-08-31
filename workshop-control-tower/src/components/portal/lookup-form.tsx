"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Search } from "lucide-react";
import { portalLookupAction } from "@/server/actions";

export default function PortalLookupForm({ defaultRo }: { defaultRo?: string }) {
  const [ro, setRo] = useState(defaultRo ?? "");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("ro", ro);
    formData.set("phoneLast4", phoneLast4);
    startTransition(async () => {
      const result = await portalLookupAction({}, formData);
      setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 w-full space-y-3">
      <div>
        <label htmlFor="ro" className="mb-1 block text-xs font-medium text-slate-600">
          Número da OS
        </label>
        <input
          id="ro"
          value={ro}
          onChange={(e) => setRo(e.target.value)}
          placeholder="Ex: RO-10234"
          required
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-base tracking-wide shadow-sm focus:border-slate-500 focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="phoneLast4" className="mb-1 block text-xs font-medium text-slate-600">
          Últimos 4 dígitos do seu telefone
        </label>
        <input
          id="phoneLast4"
          value={phoneLast4}
          onChange={(e) => setPhoneLast4(e.target.value)}
          inputMode="numeric"
          maxLength={4}
          placeholder="0000"
          required
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-center text-base tracking-widest shadow-sm focus:border-slate-500 focus:outline-none"
        />
        <p className="mt-1 text-center text-[11px] text-slate-400">
          Usamos isso apenas para confirmar que a OS é sua.
        </p>
      </div>
      {error && <p className="text-center text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
      >
        <Search size={16} />
        {pending ? "Consultando…" : "Consultar status"}
      </button>
    </form>
  );
}

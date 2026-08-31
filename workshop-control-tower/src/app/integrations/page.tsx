"use client";

import { CheckCircle2, CircleDashed, Plug } from "lucide-react";
import { useWorkshopStore } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";

export default function IntegrationsPage() {
  const hydrated = useHydrated();
  const connectors = useWorkshopStore((s) => s.connectors);

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Integrações</h1>
        <p className="mt-1 text-sm text-slate-500">
          A torre de controle não substitui o DMS da sua concessionária — ela se conecta a ele e aos
          demais sistemas que sua oficina já usa, sem exigir troca de plataforma.
        </p>
      </div>

      {!hydrated ? (
        <p className="text-sm text-slate-400">Carregando…</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {connectors.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <Plug size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {c.category}
                    </p>
                    <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                  </div>
                </div>
                {c.connected ? (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 size={13} />
                    Conectado
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">
                    <CircleDashed size={13} />
                    Disponível
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs text-slate-500">{c.detail}</p>
              {c.connected && (
                <p className="mt-2 text-[10px] text-slate-400">
                  Última sincronização: {new Date(c.lastSync).toLocaleTimeString("pt-BR")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
        Piloto: conectores acima são simulados para fins de demonstração comercial. Em produção, cada
        integração é configurada com as credenciais reais do DMS, gateway de pagamento e parceiro de
        mobilidade da concessionária.
      </div>
    </div>
  );
}

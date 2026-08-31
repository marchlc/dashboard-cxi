"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, CreditCard, QrCode } from "lucide-react";
import { payAsCustomerAction } from "@/server/actions";
import type { CustomerOrderView } from "@/lib/types";

export default function PaymentCard({ order }: { order: CustomerOrderView }) {
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [method, setMethod] = useState<"pix" | "card" | null>(null);
  const [isPending, startTransition] = useTransition();

  const amount = order.totalAmount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (paymentStatus === "paid") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <CheckCircle2 className="shrink-0 text-emerald-600" size={22} />
        <div>
          <p className="text-sm font-semibold text-emerald-800">Pagamento confirmado</p>
          <p className="text-xs text-emerald-700">{amount} recebido com sucesso.</p>
        </div>
      </div>
    );
  }

  function pay() {
    startTransition(async () => {
      const updated = await payAsCustomerAction(order.roNumber);
      setPaymentStatus(updated.paymentStatus);
      setMethod(null);
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">Pagamento do serviço</p>
        <p className="text-lg font-semibold text-slate-900">{amount}</p>
      </div>
      <p className="mt-1 text-xs text-slate-500">Pague online e retire seu veículo sem espera no caixa.</p>

      {!method && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            onClick={() => setMethod("pix")}
            className="flex flex-col items-center gap-1.5 rounded-lg border border-slate-200 py-3 text-xs font-medium text-slate-600 hover:border-slate-400"
          >
            <QrCode size={20} />
            Pix
          </button>
          <button
            onClick={() => setMethod("card")}
            className="flex flex-col items-center gap-1.5 rounded-lg border border-slate-200 py-3 text-xs font-medium text-slate-600 hover:border-slate-400"
          >
            <CreditCard size={20} />
            Cartão
          </button>
        </div>
      )}

      {method && (
        <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
          {method === "pix" ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="flex h-28 w-28 items-center justify-center rounded-md bg-white ring-1 ring-slate-200">
                <QrCode size={64} className="text-slate-800" />
              </div>
              <p className="text-xs text-slate-500">Escaneie o QR Code no app do seu banco</p>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                placeholder="Número do cartão"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                defaultValue="4242 4242 4242 4242"
                readOnly
              />
              <div className="flex gap-2">
                <input
                  placeholder="MM/AA"
                  className="w-1/2 rounded-md border border-slate-200 px-3 py-2 text-sm"
                  defaultValue="12/29"
                  readOnly
                />
                <input
                  placeholder="CVC"
                  className="w-1/2 rounded-md border border-slate-200 px-3 py-2 text-sm"
                  defaultValue="123"
                  readOnly
                />
              </div>
            </div>
          )}
          <button
            onClick={pay}
            disabled={isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {isPending ? "Processando…" : `Pagar ${amount}`}
          </button>
          <p className="text-center text-[10px] text-slate-400">
            Ambiente de demonstração — nenhuma cobrança real é realizada.
          </p>
        </div>
      )}
    </div>
  );
}

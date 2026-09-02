"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, CreditCard, Wallet } from "lucide-react";
import { payAsCustomerAction } from "@/server/actions";
import { formatCurrency } from "@/lib/sla";
import type { CustomerOrderView } from "@/lib/types";

export default function PaymentCard({ order }: { order: CustomerOrderView }) {
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [method, setMethod] = useState<"card" | "wallet" | null>(null);
  const [isPending, startTransition] = useTransition();

  const amount = formatCurrency(order.totalAmount);

  if (paymentStatus === "paid") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-success-100 bg-success-50 p-4">
        <CheckCircle2 className="shrink-0 text-success-600" size={22} />
        <div>
          <p className="text-sm font-semibold text-success-700">Payment received</p>
          <p className="text-xs text-success-700/80">
            {amount} paid — you can pick up your vehicle without stopping at the cashier.
          </p>
        </div>
      </div>
    );
  }

  function pay() {
    startTransition(async () => {
      const updated = await payAsCustomerAction(order.orderNumber);
      setPaymentStatus(updated.paymentStatus);
      setMethod(null);
    });
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Your service total</p>
        <p className="text-lg font-semibold text-ink">{amount}</p>
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        Pay online and skip the cashier line when you pick up.
      </p>

      {!method && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => setMethod("card")}
            className="flex flex-col items-center gap-1.5 rounded-lg border border-line py-3.5 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
          >
            <CreditCard size={20} />
            Card
          </button>
          <button
            onClick={() => setMethod("wallet")}
            className="flex flex-col items-center gap-1.5 rounded-lg border border-line py-3.5 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
          >
            <Wallet size={20} />
            Digital wallet
          </button>
        </div>
      )}

      {method && (
        <div className="mt-4 space-y-3 rounded-lg bg-surface-soft p-3.5">
          {method === "wallet" ? (
            <div className="flex flex-col items-center gap-2 py-3">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface ring-1 ring-line">
                <Wallet size={28} className="text-brand-600" />
              </span>
              <p className="text-xs text-ink-soft">Confirm with your wallet to finish.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                aria-label="Card number"
                className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-soft"
                defaultValue="4242 4242 4242 4242"
                readOnly
              />
              <div className="flex gap-2">
                <input
                  aria-label="Expiration"
                  className="w-1/2 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-soft"
                  defaultValue="12/29"
                  readOnly
                />
                <input
                  aria-label="Security code"
                  className="w-1/2 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-soft"
                  defaultValue="123"
                  readOnly
                />
              </div>
            </div>
          )}
          <button
            onClick={pay}
            disabled={isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isPending ? "Processing…" : `Pay ${amount}`}
          </button>
          <p className="text-center text-[11px] text-ink-faint">
            Demo environment — no real charge is made.
          </p>
        </div>
      )}
    </div>
  );
}

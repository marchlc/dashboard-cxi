"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Search } from "lucide-react";
import { portalLookupAction } from "@/server/actions";

export default function PortalLookupForm({ defaultOrderNumber }: { defaultOrderNumber?: string }) {
  const [orderNumber, setOrderNumber] = useState(defaultOrderNumber ?? "");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("orderNumber", orderNumber);
    formData.set("phoneLast4", phoneLast4);
    startTransition(async () => {
      const result = await portalLookupAction({}, formData);
      setError(result.error);
    });
  }

  const fieldClass =
    "w-full rounded-lg border border-line bg-surface px-4 py-3 text-center text-base text-ink placeholder:text-ink-faint focus:border-brand-400 focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="mt-7 w-full space-y-4">
      <div>
        <label htmlFor="orderNumber" className="mb-1.5 block text-sm font-medium text-ink-soft">
          Repair order number
        </label>
        <input
          id="orderNumber"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="RO-10234"
          required
          className={`${fieldClass} tracking-wide`}
        />
      </div>
      <div>
        <label htmlFor="phoneLast4" className="mb-1.5 block text-sm font-medium text-ink-soft">
          Last 4 digits of your phone number
        </label>
        <input
          id="phoneLast4"
          value={phoneLast4}
          onChange={(e) => setPhoneLast4(e.target.value)}
          inputMode="numeric"
          maxLength={4}
          placeholder="0000"
          required
          className={`${fieldClass} tracking-[0.4em]`}
        />
        <p className="mt-1.5 text-center text-xs text-ink-faint">
          We use this only to confirm the repair order is yours.
        </p>
      </div>
      {error && <p className="text-center text-sm text-alert-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        <Search size={16} />
        {pending ? "Checking…" : "Check my service"}
      </button>
    </form>
  );
}

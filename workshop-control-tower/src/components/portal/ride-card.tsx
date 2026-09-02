"use client";

import { useState, useTransition } from "react";
import { Car, MapPin } from "lucide-react";
import { requestRideAction } from "@/server/actions";
import type { CustomerOrderView } from "@/lib/types";

export default function RideCard({ order }: { order: CustomerOrderView }) {
  const [rideRequestedAt, setRideRequestedAt] = useState(order.rideRequestedAt);
  const [isPending, startTransition] = useTransition();

  function requestRide() {
    startTransition(async () => {
      const updated = await requestRideAction(order.orderNumber);
      setRideRequestedAt(updated.rideRequestedAt);
    });
  }

  if (rideRequestedAt) {
    return (
      <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Car size={20} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Your ride is on the way</p>
            <p className="text-xs text-ink-soft">John P. · Silver Equinox · arriving in 4 min</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface-soft p-2.5 text-xs text-ink-soft">
          <MapPin size={14} />
          Meet your driver at the service drive entrance.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
      <p className="text-sm font-semibold text-ink">Need a ride?</p>
      <p className="mt-1 text-xs text-ink-soft">
        While your vehicle is with us, request a ride to wherever you need to be.
      </p>
      <button
        onClick={requestRide}
        disabled={isPending}
        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-lg border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60"
      >
        <Car size={16} />
        {isPending ? "Requesting…" : "Request a ride"}
      </button>
    </div>
  );
}

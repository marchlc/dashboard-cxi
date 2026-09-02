import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PaymentCard from "@/components/portal/payment-card";
import RideCard from "@/components/portal/ride-card";
import StatusTimeline from "@/components/portal/status-timeline";
import { getCustomerOrder } from "@/server/dal";
import { requirePortalSession } from "@/server/session";
import { customerStatusLabel } from "@/lib/status";
import { formatMinutes } from "@/lib/sla";
import { orderNumberSchema } from "@/server/validation";

const IN_SHOP_STATUSES = [
  "checked_in",
  "diagnosis",
  "awaiting_approval",
  "in_repair",
  "quality_check",
];

export default async function PortalOrderPage({ params }: PageProps<"/portal/[order]">) {
  const { order: rawOrderNumber } = await params;
  const parsed = orderNumberSchema.safeParse(rawOrderNumber);

  if (!parsed.success) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-lg font-semibold text-ink">We couldn&apos;t find that repair order</p>
        <Link href="/portal" className="mt-3 text-sm font-medium text-brand-600 underline">
          Back to lookup
        </Link>
      </div>
    );
  }

  const orderNumber = parsed.data;
  await requirePortalSession(orderNumber);
  const order = await getCustomerOrder(orderNumber);

  const isReady = order.status === "ready_for_pickup" || order.status === "delivered";
  const isInShop = IN_SHOP_STATUSES.includes(order.status);
  const promisedTime = order.promisedAt
    ? new Date(order.promisedAt).toLocaleString("en-US", {
        weekday: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="mx-auto w-full max-w-md flex-1 px-4 py-6">
      <Link
        href="/portal"
        className="mb-4 flex items-center gap-1 text-xs font-medium text-ink-soft hover:text-ink"
      >
        <ChevronLeft size={14} />
        Look up another order
      </Link>

      <div className="rounded-xl border border-line bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
              Repair order
            </p>
            <p className="text-lg font-semibold text-ink">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Vehicle</p>
            <p className="text-sm font-semibold text-ink">
              {order.vehicle.make} {order.vehicle.model}
            </p>
            <p className="text-xs text-ink-soft">{order.vehicle.plate}</p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-brand-600 p-4 text-white">
          <p className="text-xs uppercase tracking-wide text-brand-100">Current status</p>
          <p className="text-xl font-semibold">{customerStatusLabel(order.status)}</p>
          {promisedTime && !isReady && (
            <p className="mt-1 text-xs text-brand-100">Estimated completion: {promisedTime}</p>
          )}
          {isReady && (
            <p className="mt-1 text-xs text-brand-100">Your vehicle is ready for pickup.</p>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surface p-5 shadow-sm">
        <p className="mb-4 text-sm font-semibold text-ink">Service timeline</p>
        <StatusTimeline status={order.status} />
      </div>

      {isInShop && (
        <div className="mt-4">
          <RideCard order={order} />
        </div>
      )}

      <div className="mt-4">
        <PaymentCard order={order} />
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-xs text-ink-soft shadow-sm">
        Estimated service time: {formatMinutes(order.estimatedMinutes)} · Service advisor:{" "}
        {order.advisor}
      </div>
    </div>
  );
}

import { Smartphone } from "lucide-react";
import PortalLookupForm from "@/components/portal/lookup-form";
import { getPublicDealershipName } from "@/server/dal";

export default async function PortalLookupPage({ searchParams }: PageProps<"/portal">) {
  const params = await searchParams;
  const orderNumber = typeof params.order === "string" ? params.order : undefined;
  const expired = params.error === "expired";
  const dealershipName = getPublicDealershipName();

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
        <Smartphone size={24} />
      </span>
      <h1 className="text-center text-2xl font-semibold text-ink">Track your service</h1>
      <p className="mt-2 text-center text-sm text-ink-soft">
        {dealershipName
          ? `Enter your repair order number from ${dealershipName} and the last 4 digits of your phone number.`
          : "Enter your repair order number and the last 4 digits of your phone number."}
      </p>
      {expired && (
        <p className="mt-4 rounded-lg bg-caution-50 px-3.5 py-2.5 text-center text-xs font-medium text-caution-700">
          Your session expired. Please look up your repair order again.
        </p>
      )}

      <PortalLookupForm defaultOrderNumber={orderNumber} />
    </div>
  );
}

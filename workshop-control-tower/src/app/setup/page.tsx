import { redirect } from "next/navigation";
import { Gauge } from "lucide-react";
import SetupWizard from "@/components/setup/setup-wizard";
import { CONNECTOR_CATALOG, isInstalled } from "@/server/config";

export default async function SetupPage() {
  if (isInstalled()) redirect("/tower");

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
          <Gauge size={24} />
        </span>
        <h1 className="text-2xl font-semibold text-ink">Set up your control tower</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
          Three short steps, about two minutes. No IT help needed — everything here can be changed
          later from Integrations.
        </p>
      </div>

      <SetupWizard
        connectors={CONNECTOR_CATALOG.map((connector) => ({
          id: connector.id,
          category: connector.category,
          name: connector.name,
          summary: connector.summary,
          providers: connector.providers,
          keyLabel: connector.keyLabel,
        }))}
      />
    </div>
  );
}

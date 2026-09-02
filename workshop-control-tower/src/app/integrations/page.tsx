import IntegrationsManager from "@/components/integrations/integrations-manager";
import { getIntegrations } from "@/server/dal";
import { requireStaffSession } from "@/server/session";

export default async function IntegrationsPage() {
  await requireStaffSession();
  const { connectors, dealership, editable } = await getIntegrations();

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-xl font-semibold text-ink">Integrations</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-soft">
          The control tower doesn&apos;t replace your DMS — it connects to it, and to the other tools
          your service department already runs. Connect or disconnect anything here yourself; no
          support ticket needed.
        </p>
      </div>

      <IntegrationsManager
        editable={editable}
        dealershipName={dealership.name}
        dealershipLocation={dealership.location}
        connectors={connectors.map((connector) => ({
          id: connector.id,
          category: connector.category,
          name: connector.name,
          summary: connector.summary,
          providers: connector.providers,
          keyLabel: connector.keyLabel,
          enabled: connector.state.enabled,
          provider: connector.state.provider,
          keyLast4: connector.state.keyLast4,
          connectedAt: connector.state.connectedAt,
        }))}
      />
    </div>
  );
}

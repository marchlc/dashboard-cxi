"use client";

import { useState, useTransition, type FormEvent } from "react";
import { CheckCircle2, CircleDashed, Loader2, Plug, RotateCw } from "lucide-react";
import clsx from "clsx";
import { saveDealershipAction, saveIntegrationAction } from "@/server/actions";

export interface ConnectorView {
  id: string;
  category: string;
  name: string;
  summary: string;
  providers: string[];
  keyLabel: string;
  enabled: boolean;
  provider: string | null;
  keyLast4: string | null;
  connectedAt: string | null;
}

type TestState = "idle" | "testing" | "healthy";

const fieldClass =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand-400 focus:outline-none";

function ConnectorCard({
  connector,
  editable,
  onSaved,
}: {
  connector: ConnectorView;
  editable: boolean;
  onSaved: (next: ConnectorView) => void;
}) {
  const [provider, setProvider] = useState(connector.provider ?? "");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [testState, setTestState] = useState<TestState>("idle");
  const [isPending, startTransition] = useTransition();

  function connect() {
    if (!provider) return setError("Choose a provider first.");
    setError(undefined);
    startTransition(async () => {
      const result = await saveIntegrationAction(connector.id, provider, apiKey || null);
      if (result.error) return setError(result.error);
      onSaved({
        ...connector,
        enabled: true,
        provider,
        keyLast4: apiKey ? apiKey.slice(-4) : connector.keyLast4,
        connectedAt: connector.connectedAt ?? new Date().toISOString(),
      });
      setApiKey("");
      setTestState("idle");
    });
  }

  function disconnect() {
    setError(undefined);
    startTransition(async () => {
      const result = await saveIntegrationAction(connector.id, null, null);
      if (result.error) return setError(result.error);
      setProvider("");
      setTestState("idle");
      onSaved({ ...connector, enabled: false, provider: null, keyLast4: null, connectedAt: null });
    });
  }

  function testConnection() {
    setTestState("testing");
    window.setTimeout(() => setTestState("healthy"), 900);
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Plug size={17} />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
              {connector.category}
            </p>
            <p className="text-sm font-semibold text-ink">{connector.name}</p>
            <p className="mt-1 text-xs text-ink-soft">{connector.summary}</p>
          </div>
        </div>
        {connector.enabled ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium text-success-700">
            <CheckCircle2 size={13} />
            Connected
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-xs font-medium text-ink-faint">
            <CircleDashed size={13} />
            Not connected
          </span>
        )}
      </div>

      {connector.enabled ? (
        <div className="mt-4 space-y-3">
          <dl className="grid gap-2 rounded-lg bg-surface-soft p-3.5 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-ink-faint">Provider</dt>
              <dd className="font-medium text-ink">{connector.provider}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">API key</dt>
              <dd className="font-medium text-ink">
                {connector.keyLast4 ? `•••• ${connector.keyLast4}` : "Not provided"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">Connected</dt>
              <dd className="font-medium text-ink">
                {connector.connectedAt
                  ? new Date(connector.connectedAt).toLocaleDateString("en-US")
                  : "—"}
              </dd>
            </div>
          </dl>
          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={testConnection}
                disabled={testState === "testing"}
                className="flex items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-60"
              >
                {testState === "testing" ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <RotateCw size={13} />
                )}
                Test connection
              </button>
              <button
                onClick={disconnect}
                disabled={isPending}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-alert-600 hover:bg-alert-50 disabled:opacity-60"
              >
                Disconnect
              </button>
              {testState === "healthy" && (
                <span className="text-xs font-medium text-success-700">
                  Connection healthy · sample data in this pilot
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        editable && (
          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <select
              aria-label={`${connector.name} provider`}
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className={fieldClass}
            >
              <option value="">Choose provider…</option>
              {connector.providers.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <input
              aria-label={connector.keyLabel}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={connector.keyLabel}
              className={fieldClass}
            />
            <button
              onClick={connect}
              disabled={isPending}
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {isPending ? "Saving…" : "Connect"}
            </button>
          </div>
        )
      )}

      {error && <p className="mt-3 text-xs text-alert-600">{error}</p>}
    </div>
  );
}

export default function IntegrationsManager({
  connectors: initialConnectors,
  dealershipName,
  dealershipLocation,
  editable,
}: {
  connectors: ConnectorView[];
  dealershipName: string;
  dealershipLocation: string;
  editable: boolean;
}) {
  const [connectors, setConnectors] = useState(initialConnectors);
  const [name, setName] = useState(dealershipName);
  const [location, setLocation] = useState(dealershipLocation);
  const [profileMessage, setProfileMessage] = useState<string | undefined>();
  const [profileError, setProfileError] = useState<string | undefined>();
  const [isSavingProfile, startProfileSave] = useTransition();

  function saveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileMessage(undefined);
    setProfileError(undefined);
    const formData = new FormData();
    formData.set("name", name);
    formData.set("location", location);
    startProfileSave(async () => {
      const result = await saveDealershipAction({}, formData);
      if (result.error) setProfileError(result.error);
      else setProfileMessage("Saved.");
    });
  }

  return (
    <div className="space-y-6">
      {!editable && (
        <p className="rounded-xl border border-caution-100 bg-caution-50 px-4 py-3 text-sm text-caution-700">
          This workspace was configured through environment variables, so these settings are
          read-only here. Run the setup wizard on a fresh install to manage them from this page.
        </p>
      )}

      <section className="rounded-xl border border-line bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-ink">Dealership details</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Shown to your customers when they track a repair order.
        </p>
        <form onSubmit={saveProfile} className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input
            aria-label="Dealership name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!editable}
            className={clsx(fieldClass, "disabled:bg-canvas disabled:text-ink-faint")}
          />
          <input
            aria-label="City and state"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={!editable}
            className={clsx(fieldClass, "disabled:bg-canvas disabled:text-ink-faint")}
          />
          <button
            type="submit"
            disabled={!editable || isSavingProfile}
            className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {isSavingProfile ? "Saving…" : "Save"}
          </button>
        </form>
        {profileError && <p className="mt-2 text-xs text-alert-600">{profileError}</p>}
        {profileMessage && <p className="mt-2 text-xs text-success-700">{profileMessage}</p>}
      </section>

      <div className="grid gap-4">
        {connectors.map((connector) => (
          <ConnectorCard
            key={connector.id}
            connector={connector}
            editable={editable}
            onSaved={(next) =>
              setConnectors((prev) => prev.map((c) => (c.id === next.id ? next : c)))
            }
          />
        ))}
      </div>

      <p className="rounded-xl border border-dashed border-line-strong bg-surface-soft p-4 text-xs text-ink-soft">
        Pilot mode: connectors are simulated so your team can try the full flow with sample data. We
        store only the last 4 characters of any key you enter — no usable credential is written to
        disk. Going live means pointing each connector at your real DMS, payment processor and ride
        partner.
      </p>
    </div>
  );
}

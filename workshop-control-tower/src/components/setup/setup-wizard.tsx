"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, Plug, ShieldCheck } from "lucide-react";
import clsx from "clsx";
import { completeSetupAction } from "@/server/actions";

interface ConnectorOption {
  id: string;
  category: string;
  name: string;
  summary: string;
  providers: string[];
  keyLabel: string;
}

interface ConnectorChoice {
  provider: string;
  apiKey: string;
}

const STEPS = [
  { title: "Your dealership", icon: Building2 },
  { title: "Your account", icon: ShieldCheck },
  { title: "Connect systems", icon: Plug },
];

export default function SetupWizard({ connectors }: { connectors: ConnectorOption[] }) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | undefined>();
  const [isPending, startTransition] = useTransition();

  const [dealershipName, setDealershipName] = useState("");
  const [dealershipLocation, setDealershipLocation] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [choices, setChoices] = useState<Record<string, ConnectorChoice>>({});

  function setChoice(id: string, patch: Partial<ConnectorChoice>) {
    setChoices((prev) => {
      const current = prev[id] ?? { provider: "", apiKey: "" };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  }

  function validateStep(): string | undefined {
    if (step === 0) {
      if (dealershipName.trim().length < 2) return "Enter your dealership name.";
      if (dealershipLocation.trim().length < 2) return "Enter your city and state.";
    }
    if (step === 1) {
      if (adminName.trim().length < 2) return "Enter your full name.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail.trim())) return "Enter a valid email address.";
      if (adminPassword.length < 10) return "Use at least 10 characters for your password.";
      if (adminPassword !== confirmPassword) return "Both passwords need to match.";
    }
    return undefined;
  }

  function next() {
    const problem = validateStep();
    if (problem) return setError(problem);
    setError(undefined);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setError(undefined);
    setStep((s) => Math.max(s - 1, 0));
  }

  function finish() {
    setError(undefined);
    startTransition(async () => {
      const result = await completeSetupAction({
        dealershipName: dealershipName.trim(),
        dealershipLocation: dealershipLocation.trim(),
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim(),
        adminPassword,
        connectors: connectors.map((connector) => ({
          id: connector.id,
          provider: choices[connector.id]?.provider || null,
          apiKey: choices[connector.id]?.apiKey || null,
        })),
      });
      if (result?.error) setError(result.error);
    });
  }

  const fieldClass =
    "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand-400 focus:outline-none";
  const labelClass = "mb-1.5 block text-sm font-medium text-ink-soft";

  return (
    <div className="w-full">
      <ol className="mb-8 flex items-center gap-2">
        {STEPS.map((entry, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li key={entry.title} className="flex flex-1 items-center gap-2">
              <span
                className={clsx(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                  done && "bg-brand-600 text-white",
                  current && "bg-brand-100 text-brand-700 ring-2 ring-brand-400",
                  !done && !current && "bg-surface text-ink-faint ring-1 ring-line"
                )}
              >
                {done ? <Check size={15} /> : index + 1}
              </span>
              <span
                className={clsx(
                  "hidden text-sm font-medium sm:inline",
                  current ? "text-ink" : "text-ink-faint"
                )}
              >
                {entry.title}
              </span>
              {index < STEPS.length - 1 && (
                <span className={clsx("h-px flex-1", done ? "bg-brand-400" : "bg-line")} />
              )}
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">Tell us about your store</h2>
              <p className="mt-1 text-sm text-ink-soft">
                This is the name your customers will see when they track their service.
              </p>
            </div>
            <div>
              <label htmlFor="dealershipName" className={labelClass}>
                Dealership name
              </label>
              <input
                id="dealershipName"
                value={dealershipName}
                onChange={(e) => setDealershipName(e.target.value)}
                placeholder="Riverside Toyota"
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="dealershipLocation" className={labelClass}>
                City and state
              </label>
              <input
                id="dealershipLocation"
                value={dealershipLocation}
                onChange={(e) => setDealershipLocation(e.target.value)}
                placeholder="Austin, TX"
                className={fieldClass}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">Create your manager account</h2>
              <p className="mt-1 text-sm text-ink-soft">
                You&apos;ll use this to sign in to the control tower. Only your service team needs it.
              </p>
            </div>
            <div>
              <label htmlFor="adminName" className={labelClass}>
                Full name
              </label>
              <input
                id="adminName"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Karen Mitchell"
                autoComplete="name"
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="adminEmail" className={labelClass}>
                Work email
              </label>
              <input
                id="adminEmail"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="service@riversidetoyota.com"
                autoComplete="username"
                className={fieldClass}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="adminPassword" className={labelClass}>
                  Password
                </label>
                <input
                  id="adminPassword"
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  autoComplete="new-password"
                  className={fieldClass}
                />
                <p className="mt-1.5 text-xs text-ink-faint">At least 10 characters.</p>
              </div>
              <div>
                <label htmlFor="confirmPassword" className={labelClass}>
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className={fieldClass}
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">Connect the systems you already use</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Pick what applies. You can skip everything here and connect it later from
                Integrations — the control tower works with sample data until then.
              </p>
            </div>
            <div className="space-y-3">
              {connectors.map((connector) => {
                const choice = choices[connector.id];
                return (
                  <div key={connector.id} className="rounded-xl border border-line bg-surface-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
                          {connector.category}
                        </p>
                        <p className="text-sm font-semibold text-ink">{connector.name}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">{connector.summary}</p>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <select
                        aria-label={`${connector.name} provider`}
                        value={choice?.provider ?? ""}
                        onChange={(e) => setChoice(connector.id, { provider: e.target.value })}
                        className={fieldClass}
                      >
                        <option value="">Skip for now</option>
                        {connector.providers.map((provider) => (
                          <option key={provider} value={provider}>
                            {provider}
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label={connector.keyLabel}
                        value={choice?.apiKey ?? ""}
                        onChange={(e) => setChoice(connector.id, { apiKey: e.target.value })}
                        placeholder={connector.keyLabel}
                        disabled={!choice?.provider}
                        className={clsx(fieldClass, "disabled:bg-canvas disabled:text-ink-faint")}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="rounded-lg bg-brand-50 px-3.5 py-3 text-xs text-brand-700">
              Pilot mode: connectors are simulated, so we keep only the last 4 characters of any key
              you paste — nothing usable is stored on disk.
            </p>
          </div>
        )}

        {error && <p className="mt-5 text-sm text-alert-600">{error}</p>}

        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || isPending}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-soft hover:bg-canvas disabled:invisible"
          >
            <ArrowLeft size={15} />
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Continue
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={isPending}
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {isPending ? "Setting up…" : "Finish setup"}
              <Check size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

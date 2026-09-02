import "server-only";
import { generateAuthSecret, hashPassword } from "./crypto";
import { readInstallFile, writeInstallFile } from "./store-file";

export interface ConnectorDefinition {
  id: string;
  category: "DMS" | "Payments" | "Mobility" | "Parts";
  name: string;
  summary: string;
  providers: string[];
  keyLabel: string;
}

/** What a dealer can connect on their own, from the Integrations page. */
export const CONNECTOR_CATALOG: ConnectorDefinition[] = [
  {
    id: "dms",
    category: "DMS",
    name: "Dealer Management System",
    summary: "Pulls repair orders, customers and vehicles into the control tower every minute.",
    providers: ["CDK Global", "Reynolds & Reynolds", "Tekion", "Dealertrack", "Auto/Mate", "Other"],
    keyLabel: "DMS API key",
  },
  {
    id: "payments",
    category: "Payments",
    name: "Online payments",
    summary: "Lets customers pay their repair order from the portal before pickup.",
    providers: ["Stripe", "Square", "Authorize.net"],
    keyLabel: "Payments API key",
  },
  {
    id: "rideshare",
    category: "Mobility",
    name: "Ride requests",
    summary: "Offers a ride to customers who leave their vehicle at the shop.",
    providers: ["Uber for Business", "Lyft Business"],
    keyLabel: "Mobility API key",
  },
  {
    id: "parts",
    category: "Parts",
    name: "Parts catalog",
    summary: "Checks part availability against your suppliers while the estimate is written.",
    providers: ["PartsTech", "RevolutionParts"],
    keyLabel: "Parts API key",
  },
];

export interface ConnectorState {
  id: string;
  enabled: boolean;
  provider: string | null;
  /**
   * Only the last 4 characters of the key the dealer entered. This pilot
   * simulates every connector, so no usable credential is ever stored.
   */
  keyLast4: string | null;
  connectedAt: string | null;
}

export interface DealershipProfile {
  name: string;
  location: string;
}

export interface AdminAccount {
  name: string;
  email: string;
  salt: Buffer;
  hash: Buffer;
}

export interface InstallState {
  installed: boolean;
  source: "env" | "file" | "none";
  installedAt: string | null;
  dealership: DealershipProfile;
  admin: AdminAccount | null;
  connectors: ConnectorState[];
}

interface StoredInstall {
  version: number;
  installedAt: string;
  authSecret: string;
  dealership: DealershipProfile;
  admin: { name: string; email: string; salt: string; hash: string };
  connectors: ConnectorState[];
}

function emptyConnectors(): ConnectorState[] {
  return CONNECTOR_CATALOG.map((c) => ({
    id: c.id,
    enabled: false,
    provider: null,
    keyLast4: null,
    connectedAt: null,
  }));
}

function fromEnv(): InstallState | null {
  const email = process.env.AUTH_EMAIL?.toLowerCase().trim();
  const password = process.env.AUTH_PASSWORD;
  if (!email || !password) return null;

  const { salt, hash } = hashPassword(password);
  return {
    installed: true,
    source: "env",
    installedAt: null,
    dealership: {
      name: process.env.DEALERSHIP_NAME || "Demo Motors",
      location: process.env.DEALERSHIP_LOCATION || "Austin, TX",
    },
    admin: { name: process.env.AUTH_NAME || "Service Manager", email, salt, hash },
    connectors: emptyConnectors().map((c) => ({
      ...c,
      enabled: c.id !== "parts",
      provider: c.id === "parts" ? null : CONNECTOR_CATALOG.find((d) => d.id === c.id)!.providers[0],
      connectedAt: c.id === "parts" ? null : new Date().toISOString(),
    })),
  };
}

function fromFile(): InstallState | null {
  const stored = readInstallFile<StoredInstall>();
  if (!stored?.admin) return null;

  return {
    installed: true,
    source: "file",
    installedAt: stored.installedAt,
    dealership: stored.dealership,
    admin: {
      name: stored.admin.name,
      email: stored.admin.email,
      salt: Buffer.from(stored.admin.salt, "hex"),
      hash: Buffer.from(stored.admin.hash, "hex"),
    },
    connectors: stored.connectors?.length ? stored.connectors : emptyConnectors(),
  };
}

function notInstalled(): InstallState {
  return {
    installed: false,
    source: "none",
    installedAt: null,
    dealership: { name: "", location: "" },
    admin: null,
    connectors: emptyConnectors(),
  };
}

// Cached because resolving the state hashes a password (scrypt) and touches disk.
const cache = globalThis as unknown as { __installState?: InstallState };

export function getInstallState(): InstallState {
  if (!cache.__installState) {
    cache.__installState = fromEnv() ?? fromFile() ?? notInstalled();
  }
  return cache.__installState;
}

export function isInstalled(): boolean {
  return getInstallState().installed;
}

function refreshCache(): void {
  cache.__installState = undefined;
}

export interface InstallInput {
  dealershipName: string;
  dealershipLocation: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  connectors: Array<{ id: string; provider: string | null; apiKey: string | null }>;
}

export function completeInstall(input: InstallInput): void {
  if (isInstalled()) throw new Error("This workspace is already set up.");

  const { salt, hash } = hashPassword(input.adminPassword);
  const now = new Date().toISOString();

  const connectors: ConnectorState[] = emptyConnectors().map((base) => {
    const chosen = input.connectors.find((c) => c.id === base.id);
    if (!chosen?.provider) return base;
    return {
      ...base,
      enabled: true,
      provider: chosen.provider,
      keyLast4: chosen.apiKey ? chosen.apiKey.slice(-4) : null,
      connectedAt: now,
    };
  });

  const stored: StoredInstall = {
    version: 1,
    installedAt: now,
    authSecret: generateAuthSecret(),
    dealership: { name: input.dealershipName, location: input.dealershipLocation },
    admin: {
      name: input.adminName,
      email: input.adminEmail.toLowerCase(),
      salt: salt.toString("hex"),
      hash: hash.toString("hex"),
    },
    connectors,
  };

  writeInstallFile(stored);
  refreshCache();
}

function requireStored(): StoredInstall {
  const stored = readInstallFile<StoredInstall>();
  if (!stored) {
    throw new Error(
      "Settings are read-only in this deployment because the workspace was configured through environment variables."
    );
  }
  return stored;
}

export function saveConnector(id: string, provider: string | null, apiKey: string | null): void {
  const definition = CONNECTOR_CATALOG.find((c) => c.id === id);
  if (!definition) throw new Error("Unknown integration.");
  if (provider && !definition.providers.includes(provider)) throw new Error("Unknown provider.");

  const stored = requireStored();
  const connectors = (stored.connectors?.length ? stored.connectors : emptyConnectors()).map((c) => {
    if (c.id !== id) return c;
    if (!provider) {
      return { id, enabled: false, provider: null, keyLast4: null, connectedAt: null };
    }
    return {
      id,
      enabled: true,
      provider,
      keyLast4: apiKey ? apiKey.slice(-4) : c.keyLast4,
      connectedAt: c.connectedAt ?? new Date().toISOString(),
    };
  });

  writeInstallFile({ ...stored, connectors });
  refreshCache();
}

export function saveDealership(profile: DealershipProfile): void {
  const stored = requireStored();
  writeInstallFile({ ...stored, dealership: profile });
  refreshCache();
}

/** True when settings live in a file this app can rewrite. */
export function settingsAreEditable(): boolean {
  return getInstallState().source === "file";
}

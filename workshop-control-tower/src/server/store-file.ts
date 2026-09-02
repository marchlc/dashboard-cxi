import "server-only";
import fs from "fs";
import path from "path";

/**
 * Where the self-install config lives. A dealer never edits this by hand —
 * the setup wizard writes it on first launch.
 */
const dataDir = process.env.WORKSHOP_DATA_DIR
  ? path.resolve(process.env.WORKSHOP_DATA_DIR)
  : path.join(process.cwd(), ".data");

export const installFilePath = path.join(dataDir, "install.json");

export function readInstallFile<T>(): T | null {
  try {
    return JSON.parse(fs.readFileSync(installFilePath, "utf8")) as T;
  } catch {
    return null;
  }
}

export function writeInstallFile(data: unknown): void {
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(installFilePath, JSON.stringify(data, null, 2), { mode: 0o600 });
}

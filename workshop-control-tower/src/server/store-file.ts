import "server-only";
import fs from "fs";
import os from "os";
import path from "path";

/**
 * Where the self-install config lives. A dealer never edits this by hand —
 * the setup wizard writes it on first launch.
 *
 * Hosts with a read-only filesystem (most serverless platforms) fall back to
 * the temp directory, so the installer still runs there. That install lasts
 * only as long as the instance, which is fine for a demo but not for a store:
 * point WORKSHOP_DATA_DIR at persistent storage for a real deployment.
 */
const preferredDir = process.env.WORKSHOP_DATA_DIR
  ? path.resolve(process.env.WORKSHOP_DATA_DIR)
  : path.join(process.cwd(), ".data");

const fallbackDir = path.join(os.tmpdir(), "service-control-tower");

const FILE_NAME = "install.json";

function candidateFiles(): string[] {
  return [path.join(preferredDir, FILE_NAME), path.join(fallbackDir, FILE_NAME)];
}

export function readInstallFile<T>(): T | null {
  for (const file of candidateFiles()) {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8")) as T;
    } catch {
      // try the next location
    }
  }
  return null;
}

export function writeInstallFile(data: unknown): void {
  const payload = JSON.stringify(data, null, 2);

  for (const dir of [preferredDir, fallbackDir]) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(path.join(dir, FILE_NAME), payload, { mode: 0o600 });
      if (dir === fallbackDir) {
        console.warn(
          `[setup] Saved the install to ${dir} because ${preferredDir} is not writable. ` +
            "It will be lost when this instance restarts — set WORKSHOP_DATA_DIR to persistent storage."
        );
      }
      return;
    } catch {
      // try the next location
    }
  }

  throw new Error(
    "Couldn't save your setup: no writable location on this server. Set WORKSHOP_DATA_DIR to a writable folder and try again."
  );
}

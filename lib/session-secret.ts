/**
 * Resolves the HMAC secret for the dashboard session cookie (Node runtime).
 * Order: SESSION_SECRET env → SUPABASE_SERVICE_ROLE_KEY env → a generated
 * secret persisted in the data dir (so built-in auth works out of the box
 * with zero env setup) → in-memory secret if the filesystem is not writable.
 * Setting SESSION_SECRET in Hostinger is still recommended: it keeps
 * sessions valid even if the data dir is reset on redeploy.
 */
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dataDir } from "./data-dir";

const g = globalThis as unknown as { __calmwordsSessionSecret?: string };

export function resolveSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (fromEnv) return fromEnv;
  if (g.__calmwordsSessionSecret) return g.__calmwordsSessionSecret;
  const file = path.join(dataDir(), ".session-secret");
  try {
    const existing = readFileSync(file, "utf8").trim();
    if (existing.length >= 32) { g.__calmwordsSessionSecret = existing; return existing; }
  } catch { /* not created yet */ }
  const generated = randomBytes(32).toString("hex");
  try {
    mkdirSync(dataDir(), { recursive: true });
    writeFileSync(file, generated, { mode: 0o600, flag: "wx" });
    g.__calmwordsSessionSecret = generated;
    return generated;
  } catch {
    // Another process may have created it first, or fs is read-only.
    try {
      const existing = readFileSync(file, "utf8").trim();
      if (existing.length >= 32) { g.__calmwordsSessionSecret = existing; return existing; }
    } catch { /* fall through to in-memory */ }
    g.__calmwordsSessionSecret = generated;
    return generated;
  }
}

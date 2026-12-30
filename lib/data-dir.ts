import path from "node:path";

/** Directory for built-in auth data (users + generated session secret). */
export function dataDir(): string {
  return process.env.AUTH_DATA_DIR || process.env.DATA_DIR || path.join(process.cwd(), "data");
}

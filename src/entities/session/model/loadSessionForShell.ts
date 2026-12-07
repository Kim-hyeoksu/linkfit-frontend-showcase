import { loadLocalSession } from "./localSessionStorage";

export function loadSessionForShell() {
  try { return loadLocalSession(); } catch { return null; }
}

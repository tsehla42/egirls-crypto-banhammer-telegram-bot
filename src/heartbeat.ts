/** Liveness file touched periodically; the container HEALTHCHECK reads its mtime. */

import { utimesSync, writeFileSync } from "node:fs";

function touch(path: string): void {
  try {
    const now = new Date();
    utimesSync(path, now, now);
  } catch {
    try {
      writeFileSync(path, "");
    } catch {
      // A failed touch must never crash the bot; the healthcheck will flag it.
    }
  }
}

/** Touch `path` now and every `intervalMs`; returns a function that stops the timer. */
export function startHeartbeat(path = "/tmp/heartbeat", intervalMs = 30_000): () => void {
  touch(path);
  const timer = setInterval(() => touch(path), intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

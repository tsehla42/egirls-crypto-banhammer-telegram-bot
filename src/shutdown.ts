/** One-shot SIGTERM/SIGINT wiring so shutdown runs exactly once per signal. */

export function onShutdown(handler: (signal: NodeJS.Signals) => void): void {
  process.once("SIGTERM", () => handler("SIGTERM"));
  process.once("SIGINT", () => handler("SIGINT"));
}

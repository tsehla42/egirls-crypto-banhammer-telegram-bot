import { afterEach, describe, expect, it, vi } from "vitest";
import { onShutdown } from "../shutdown";

describe("onShutdown", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    process.removeAllListeners("SIGTERM");
    process.removeAllListeners("SIGINT");
  });

  it("invokes the handler exactly once per signal", () => {
    const handler = vi.fn();
    onShutdown(handler);
    process.emit("SIGTERM");
    process.emit("SIGTERM");
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith("SIGTERM");
  });

  it("handles SIGINT as well as SIGTERM", () => {
    const handler = vi.fn();
    onShutdown(handler);
    process.emit("SIGINT");
    expect(handler).toHaveBeenCalledWith("SIGINT");
  });

  it("registers listeners for both signals", () => {
    const beforeTerm = process.listenerCount("SIGTERM");
    const beforeInt = process.listenerCount("SIGINT");
    onShutdown(() => {});
    expect(process.listenerCount("SIGTERM")).toBe(beforeTerm + 1);
    expect(process.listenerCount("SIGINT")).toBe(beforeInt + 1);
  });
});

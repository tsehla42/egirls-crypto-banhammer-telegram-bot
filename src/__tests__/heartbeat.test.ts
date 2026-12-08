import { mkdtempSync, rmSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startHeartbeat } from "../heartbeat";

describe("startHeartbeat", () => {
  let dir: string;
  let path: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "heartbeat-"));
    path = join(dir, "heartbeat");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const age = (ms: number) => {
    const past = new Date(Date.now() - ms);
    utimesSync(path, past, past);
    return statSync(path).mtimeMs;
  };

  it("touches the file immediately on start", () => {
    const stop = startHeartbeat(path, 60_000);
    expect(statSync(path).mtimeMs).toBeGreaterThan(Date.now() - 5_000);
    stop();
  });

  it("keeps touching the file on every interval", async () => {
    const stop = startHeartbeat(path, 20);
    const before = age(60_000);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(statSync(path).mtimeMs).toBeGreaterThan(before);
    stop();
  });

  it("stops touching after the returned stop function runs", async () => {
    const stop = startHeartbeat(path, 20);
    stop();
    const before = age(60_000);
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(statSync(path).mtimeMs).toBe(before);
  });

  it("never throws when the file cannot be written", () => {
    const missingDir = join(dir, "does-not-exist", "heartbeat");
    const stop = startHeartbeat(missingDir, 60_000);
    expect(() => stop()).not.toThrow();
  });
});

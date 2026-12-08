import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEYS = [
  "API_KEY",
  "BOT_TOKEN",
  "TEST_USER_ID",
  "CHAT_ID",
  "ID_VIOLATIONS_LOG_CHANNEL",
  "WHITELISTED_CHAT_IDS",
  "BOT_ADMIN_IDS",
  "NODE_ENV",
] as const;

describe("config", () => {
  let saved: Record<string, string | undefined>;

  beforeEach(() => {
    saved = {};
    for (const k of KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    // Skip dotenv's .env file so the test only sees the env set below.
    process.env.NODE_ENV = "production";
    vi.resetModules();
  });

  afterEach(() => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    vi.resetModules();
  });

  const load = async () => import("../config");

  it("boots without TEST_USER_ID (script-only setting)", async () => {
    process.env.BOT_TOKEN = "123:TESTTOKEN";
    process.env.CHAT_ID = "-1000000000001";
    process.env.ID_VIOLATIONS_LOG_CHANNEL = "-1000000000002";
    await expect(load()).resolves.toBeDefined();
  });

  it("exports BOT_TOKEN and no API_KEY", async () => {
    process.env.BOT_TOKEN = "123:TESTTOKEN";
    process.env.CHAT_ID = "-1000000000001";
    process.env.ID_VIOLATIONS_LOG_CHANNEL = "-1000000000002";
    const config = await import("../config");
    expect(config.BOT_TOKEN).toBe("123:TESTTOKEN");
    expect(config).not.toHaveProperty("API_KEY");
  });

  it("does not carry TEST_USER_ID", async () => {
    process.env.BOT_TOKEN = "123:TESTTOKEN";
    process.env.CHAT_ID = "-1000000000001";
    process.env.ID_VIOLATIONS_LOG_CHANNEL = "-1000000000002";
    const config = await import("../config");
    expect(config).not.toHaveProperty("TEST_USER_ID");
  });

  it("fails fast when BOT_TOKEN is missing", async () => {
    process.env.CHAT_ID = "-1000000000001";
    process.env.ID_VIOLATIONS_LOG_CHANNEL = "-1000000000002";
    await expect(import("../config")).rejects.toThrow(/BOT_TOKEN/);
  });
});

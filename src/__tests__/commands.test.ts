import { afterEach, describe, expect, it, vi } from "vitest";
import { COMMANDS, syncCommandMenu } from "../commands";

type Call = {
  kind: "delete" | "set";
  commands?: unknown;
  scope: { type: string; chat_id?: number };
};

function fakeApi(opts: { failDelete?: boolean; failSetFor?: number[] } = {}) {
  const calls: Call[] = [];
  const api = {
    async deleteMyCommands(other?: { scope?: unknown }) {
      calls.push({ kind: "delete", scope: other?.scope as Call["scope"] });
      if (opts.failDelete) throw new Error("delete failed");
      return true as const;
    },
    async setMyCommands(commands: unknown, other?: { scope?: unknown }) {
      const scope = other?.scope as Call["scope"];
      calls.push({ kind: "set", commands, scope });
      if (opts.failSetFor?.includes(scope.chat_id ?? -1)) throw new Error("set failed");
      return true as const;
    },
  };
  return { api, calls };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("syncCommandMenu", () => {
  it("clears the default scope and registers the menu for every admin chat", async () => {
    const { api, calls } = fakeApi();
    await syncCommandMenu(api, [111, 222]);
    expect(calls[0]).toMatchObject({ kind: "delete", scope: { type: "default" } });
    const sets = calls.filter((c) => c.kind === "set");
    expect(sets.map((c) => c.scope.chat_id)).toEqual([111, 222]);
    expect(sets.every((c) => c.scope.type === "chat")).toBe(true);
    for (const set of sets) expect(set.commands).toEqual(COMMANDS);
  });

  it("registers nothing when there are no admins", async () => {
    const { api, calls } = fakeApi();
    await syncCommandMenu(api, []);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.kind).toBe("delete");
  });

  it("never throws: delete failure still registers the admin menus", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { api, calls } = fakeApi({ failDelete: true });
    await expect(syncCommandMenu(api, [111])).resolves.toBeUndefined();
    expect(calls.filter((c) => c.kind === "set")).toHaveLength(1);
    expect(spy).toHaveBeenCalledTimes(1);
    const [first, second] = spy.mock.calls[0];
    expect(second).toBeUndefined();
    expect(String(first)).toContain("[Commands]");
    expect(String(first)).not.toContain("at async");
  });

  it("never throws: a failing admin does not stop the remaining admins", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { api, calls } = fakeApi({ failSetFor: [111] });
    await expect(syncCommandMenu(api, [111, 222])).resolves.toBeUndefined();
    expect(calls.filter((c) => c.kind === "set").map((c) => c.scope.chat_id)).toEqual([111, 222]);
    expect(console.error).toHaveBeenCalled();
  });

  it("skips channel and group ids — Telegram has no command menus there", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { api, calls } = fakeApi();
    await syncCommandMenu(api, [111, -1001234567890, -1009876543210, 222]);
    expect(calls.filter((c) => c.kind === "set").map((c) => c.scope.chat_id)).toEqual([111, 222]);
    expect(calls[0]).toMatchObject({ kind: "delete", scope: { type: "default" } });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("logs unreachable admins as one short string, not an error dump", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { api } = fakeApi({ failSetFor: [111] });
    await syncCommandMenu(api, [111]);
    expect(spy).toHaveBeenCalledTimes(1);
    const [first, second] = spy.mock.calls[0];
    expect(second).toBeUndefined();
    expect(first).toContain("[Commands]");
    expect(first).toContain("111");
    expect(first).toContain("set failed");
    expect(String(first)).not.toContain("at async");
  });
});

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

/** Walk up to the directory containing bot.sh. */
function repoRoot(): string {
  let dir = __dirname;
  for (;;) {
    if (existsSync(join(dir, "bot.sh"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error("bot.sh not found above src/__tests__/");
    dir = parent;
  }
}

const IGNORED_DIRS = new Set(["__tests__", "node_modules", "dist"]);

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      out.push(...sourceFiles(join(dir, entry.name)));
    } else if (entry.name.endsWith(".ts")) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

/** Every environment variable the production code and scripts read. */
function codeKeys(root: string): Set<string> {
  const keys = new Set<string>();
  const envVarRead = /\benv\s*\.get\(\s*"([A-Z_][A-Z0-9_]*)"/g;
  const processEnvRead = /\bprocess\.env\.([A-Z_][A-Z0-9_]*)/g;
  const files = [...sourceFiles(join(root, "src")), ...sourceFiles(join(root, "scripts"))];
  for (const file of files) {
    const text = readFileSync(file, "utf-8");
    for (const match of text.matchAll(envVarRead)) keys.add(match[1]);
    for (const match of text.matchAll(processEnvRead)) keys.add(match[1]);
  }
  // Set by Docker/the runtime, documented in docs/configuration — never in .env.example.
  keys.delete("NODE_ENV");
  return keys;
}

/** Every key defined in .env.example (comment and blank lines skipped). */
function exampleKeys(root: string): Set<string> {
  const text = readFileSync(join(root, ".env.example"), "utf-8");
  const keys = new Set<string>();
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) keys.add(trimmed.slice(0, eq).trim());
  }
  return keys;
}

describe(".env.example", () => {
  const root = repoRoot();

  it("defines exactly the settings the code reads", () => {
    const code = codeKeys(root);
    const example = exampleKeys(root);
    expect(code.size).toBeGreaterThan(0);
    // Read by code but missing from .env.example:
    expect([...code].filter((k) => !example.has(k))).toEqual([]);
    // Documented in .env.example but read nowhere:
    expect([...example].filter((k) => !code.has(k))).toEqual([]);
  });
});

---
applyTo: '**'
---

# Agent Instructions — egirls-crypto-banhammer-telegram-bot

## Project Overview

Telegram bot for moderating group chats against spam accounts. Written in TypeScript with grammY framework. Runs via Docker in production. See [docs/README.md](docs/README.md) for full project documentation.

## Documentation

- [Architecture](docs/architecture/) — Directory structure, message flow, skip logic, caching
- [Validators](docs/validators/) — All 5 rules, algorithms, thresholds, how to add new rules
- [Services](docs/services/) — Ban, reply, forwarding, logging, permissions, chat registry
- [Deployment](docs/deployment/) — Dockerfile, docker-compose, bot.sh commands
- [Configuration](docs/configuration/) — Environment variables, log format
- Incidents — Post-incident reports, prevention checklists. **Local only**: `docs/incidents/` is gitignored (not present in fresh clones)

## Code Conventions

- All source in `src/`, compiled to `dist/`
- Services are stateless functions, exported from barrel `index.ts`
- Validators return match info or null; the orchestrator (`validateMessage`) builds `ValidationResult`
- Use `console.log` / `console.error` with `[ServiceName]` prefix for logging
- grammY `Context` is passed through handlers; avoid storing state between messages

## Do Not

- Do not create .md files unless explicitly asked
- Do not commit changes without user approval
- Spam rules live in `src/spam-rules.ts` — they directly control who gets banned; all entries must be regex with the `i` flag
- Do not add multi-line comment blocks in `src/spam-rules.ts` — provenance/notes go inline on the rule's own line (`/pattern/i, // comment`)
- Do not use unescaped angle brackets in strings sent with `parse_mode: "HTML"` — `<` must be `&lt;`, `>` must be `&gt;` unless it's a known Telegram tag (`<b>`, `<i>`, `<code>`, `<a>`). See the incident report in `docs/incidents/` (local, gitignored) for a real example of this causing silent failures.

## Operations

- **Command menu:** `./bot.sh` (no args) lists every command; `./bot.sh <name> --help` shows one. Commands that talk to the server (`status`, `logs`, `deploy`, `restart`, `stop`, `pull-logs`, `pull-data`, `version`) need a local `deploy.env` — `cp deploy.env.example deploy.env` (gitignored; the real SSH host lives in `~/.ssh/config`).
- Run tests: `./bot.sh test` (bot.sh contract suite + `npx tsc --noEmit` + vitest) or `npm test`
- Pull bot logs from prod: `./bot.sh pull-logs` → `pulled/<date>/logs/`; chat registry: `./bot.sh pull-data` → `pulled/<date>/data/`
- Local dev: `./bot.sh dev` — needs `.env` (`cp .env.example .env`; the bot token setting is `BOT_TOKEN`)
- **Spam rule batches:** `npm run probe -- <file>` (JSON array, `---`-separated text, or `-` for stdin) runs messages through the real pipeline (banned_channel → mixed → keyword → greek → korean → chinese). PASSED = needs new rules (analyze full text); FLAGGED = harvest extra markers from the `also matches` lines. **Pasted batches may include chat-log decorations — `[date] username:` header lines and `Forwarded from <name>` lines; strip both, only the message body is real text (`validateMessage` never sees forward headers).** After adding rules: re-probe → promote batch to `src/validators/__tests__/recentSpamMessages.test.ts` → `npm test` → increment `version` in `package.json` by 0.0.1 → `npm install` to update the lockfile

**Version bumping:** increment `version` **once per changeset**, not per batch. If several spam batches were handled in one working session (same session, one delivery), a single +0.0.1 covers all of them — three batches in a day = `x.y.z` → `x.y.(z+1)`, not +3.

**Deploy requires a commit first:** `./bot.sh deploy` runs `git fetch origin && git reset --hard origin/main` on the server — it deploys **pushed commits from GitHub only**. Uncommitted (or unpushed) local changes deploy nothing; the bot just re-runs the old code. Order is always: `npm test` green → commit → push → deploy.

**Deploy timing:** `./bot.sh deploy` runs remotely and can take several minutes. Run it and return without waiting for it to finish — the script handles everything internally.

**Production bot:** If asked to check logs, verify behavior, or inspect anything on the running prod bot, SSH to server and use `docker logs` or `docker exec`. See [docs/deployment/](docs/deployment/) for full deployment details and server the bot is running on.

## Notes for Tools

- Use context7 to get info about grammY and Telegram Bot API
- Use `fd` and `rg` in terminal, preferable over `grep` and `find`

## Todo

If `docs/todo.md` exists, read it and suggest a relevant item to the human partner at the
start or end of a session. It is gitignored (owner's private backlog) — never commit it.

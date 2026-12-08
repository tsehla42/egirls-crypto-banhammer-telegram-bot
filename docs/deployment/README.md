# Deployment

The bot runs in Docker Compose on the home server. The server pulls code from git and
builds the image itself.

## `deploy.env`

Local, gitignored config for commands that talk to the server. Copy
[`deploy.env.example`](../../deploy.env.example) to `deploy.env`:

| Key | Meaning | Default |
|---|---|---|
| `DEPLOY_HOST` | SSH alias of the server (real address and user live in `~/.ssh/config`) | — (required) |
| `DEPLOY_DIR` | project directory on the server; keep the quotes so `~` expands remotely | — (required) |
| `DEPLOY_REMOTE` | git remote the server fetches from | `origin` |
| `DEPLOY_BRANCH` | branch to deploy | `main` |

If `deploy.env` is missing or lacks `DEPLOY_HOST`/`DEPLOY_DIR`, server commands exit 2
telling you to run `cp deploy.env.example deploy.env`.

## First-time server setup

1. Clone the repo from `origin` into `DEPLOY_DIR` on the server.
2. In that directory create `.env` (copy `.env.example`, set `BOT_TOKEN`, `CHAT_ID`,
   `ID_VIOLATIONS_LOG_CHANNEL`, … — see [Configuration](../configuration/README.md)).
3. Run `./bot.sh up`. It pre-creates `data/` and `logs/` as the invoking user — otherwise
   Docker creates them root-owned — then runs a single cached `docker compose up -d --build`.

After that, deploy from your machine with `./bot.sh deploy`: it SSHes to the server,
runs `git fetch`, `git reset --hard <remote>/<branch>`, then `./bot.sh up`.

## `bot.sh` commands

`./bot.sh` (no args) lists them; `./bot.sh <name> --help` shows one. Numbers are stable
across bots; bot-specific commands start at 20.

| # | Command | Does |
|---|---|---|
| 1 | `status [--json] [--local]` | container state, health, image commit vs checkout HEAD |
| 2 | `logs [-f] [-n N] [--local]` | `docker compose logs` |
| 3 | `deploy [--fresh] [--yes]` | fetch, hard reset, `up` on the server |
| 4 | `up [--fresh]` | create bind mounts, `docker compose up -d --build` |
| 5 | `restart [--local]` | `docker compose restart` |
| 6 | `stop [--yes] [--local]` | `docker compose down` |
| 7 | `pull-logs` | copy server `logs/` into `./pulled/<date>/logs/` |
| 8 | `pull-data` | copy server `data/` into `./pulled/<date>/data/` |
| 9 | `version [--json] [--local]` | manifest version + git sha, local vs server |
| 10 | `test` | bot.sh contract suite + typecheck + tests |
| 11 | `dev` | run the bot locally in the foreground with `.env` |
| 20 | `probe <file>` | run spam rules against a message batch |
| 21 | `list-groups` | list the Telegram groups the bot is in |
| 22 | `unban-test-user` | unban `TEST_USER_ID` from every bot group |

**Where commands act:** `status`, `logs`, `restart`, `stop`, `pull-logs`, `pull-data`
and `version` act on the **server** (via `deploy.env`) unless you pass `--local`.
`./bot.sh stop` without `--local` stops the server's bot, not a local one. `deploy` also
targets the server. `up`, `test`, `dev` and the 20+ commands run where you run them.

Scripting rules: `bot.sh` never reads stdin unless stdin and stdout are both TTYs.
`stop` and `deploy --fresh` ask for confirmation on a TTY; otherwise pass `--yes` or
they exit 2. Results go to stdout, progress to stderr. Exit codes: 0 ok · 1 failed ·
2 usage error / missing config.

## Docker builds and caching

Builds are cached on purpose. Docker invalidates `COPY` layers by content, so a normal
`docker compose up -d --build` always picks up code changes. The compose file sets a
top-level `name:` (`egirls-crypto-banhammer-telegram-bot`) so build and run use the same
project.

Use `--fresh` (`./bot.sh up --fresh`, `./bot.sh deploy --fresh`) only as an escape hatch:
it rebuilds the image from scratch, bypassing the layer cache.

The build records the commit as a `git.sha` label (`ARG GIT_SHA`, exported by `up.sh`
from `git rev-parse --short HEAD`); `./bot.sh status` compares the running image's label
with your checkout's HEAD.

The image is slim: the build stage compiles TypeScript, a deps stage installs
production-only dependencies, and the runtime stage carries only `dist/`, `node_modules`
and `package.json` — no source, no `scripts/`, no dev tooling (see `.dockerignore`).

## Health and restarts

The bot touches `/tmp/heartbeat` every 30 s; the image `HEALTHCHECK` reports healthy while
the file's mtime is under 120 s old. This is **informational**: Docker does not
auto-restart unhealthy containers outside swarm. `./bot.sh status` shows health; crashes
are handled by `restart: unless-stopped`.

On SIGTERM/SIGINT (for example `docker stop`) the bot stops polling and exits promptly,
so `docker stop` returns well before its 10 s kill timeout.

Container logs rotate via the `json-file` driver (`max-size: 10m`, `max-file: "3"`).

## Monitoring

```bash
./bot.sh status          # container state, health, image vs checkout
./bot.sh logs -f         # follow logs on the server
./bot.sh logs -n 50      # last 50 lines
```

## Utility scripts

```bash
npm run list-groups       # groups the bot is in
npm run unban-test-user   # needs TEST_USER_ID in .env (script-only setting)
./bot.sh probe <file>     # spam-rule batch probe (see AGENTS.md)
```

## Development

```bash
npm install
./bot.sh dev              # needs .env; runs npm run dev (tsc watch + nodemon)
./bot.sh test             # bot.sh contract suite + npx tsc --noEmit + vitest
```

## Environment setup

1. Copy `.env.example` to `.env`
2. Fill in required values (see [Configuration](../configuration/))
3. Build and start: `./bot.sh up`

## File Structure on Disk

```
project/
├── .env                    # Environment variables (gitignored)
├── deploy.env              # Server connection for bot.sh (gitignored)
├── bot.sh                  # Command dispatcher (see table above)
├── docker-compose.yml      # name, init, logging limits, GIT_SHA build arg
├── Dockerfile              # build → deps → slim runtime, HEALTHCHECK
├── .dockerignore
├── src/                    # TypeScript source (not copied into the runtime image)
├── dist/                   # Compiled JavaScript (generated)
├── references/             # Dev-only message-cleaning tools (not in the image)
├── logs/                   # Ban log files (created at runtime)
├── data/                   # chat-registry.json, banned-channels.json
├── pulled/                 # pull-logs / pull-data output (gitignored)
└── scripts/                # bot.sh command scripts + .ts utilities
    ├── lib.sh, status.sh, logs.sh, deploy.sh, up.sh, …
    ├── probe.sh, list-groups.sh, unban-test-user.sh
    ├── list-bot-groups.ts, unban-test-user.ts
    └── tests/              # bot.sh contract suite (run by ./bot.sh test)
```

## Related

- [Configuration](../configuration/) — Environment variables
- [Architecture](../architecture/) — Project structure

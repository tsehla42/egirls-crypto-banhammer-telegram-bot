#!/usr/bin/env bash
# Thin dispatcher over one command table; logic lives in scripts/.
# Never sources .env; never reads stdin unless stdin and stdout are TTYs.
set -euo pipefail

# shellcheck source=scripts/lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/scripts/lib.sh"

# "num|name|script args|flags|description" — numbers are stable across bots.
COMMANDS=(
  "1|status|status.sh|[--json] [--local]|container state, health, image commit vs checkout HEAD"
  "2|logs|logs.sh|[-f] [-n N] [--local]|docker compose logs"
  "3|deploy|deploy.sh|[--fresh] [--yes]|ssh to server: fetch, hard reset, then up"
  "4|up|up.sh|[--fresh]|create bind mounts, then docker compose up -d --build"
  "5|restart|restart.sh|[--local]|docker compose restart"
  "6|stop|stop.sh|[--yes] [--local]|docker compose down"
  "7|pull-logs|pull.sh logs||copy server logs/ into ./pulled/<date>/"
  "8|pull-data|pull.sh data||copy server data/ into ./pulled/<date>/"
  "9|version|version.sh|[--json] [--local]|manifest version + git sha, local vs server"
  "10|test|test.sh||typecheck + tests (stack-provided)"
  "11|dev|dev.sh||run the bot locally in the foreground with .env (stack-provided)"
)
# --- bot-specific commands (20+) ---
COMMANDS+=("20|probe|probe.sh|[file]|run spam rules against a message batch")
COMMANDS+=("21|list-groups|list-groups.sh||list the Telegram groups the bot is in")
COMMANDS+=("22|unban-test-user|unban-test-user.sh||unban TEST_USER_ID from every bot group")
# --- end bot-specific commands ---

print_help() {
  local line num name script flags desc bold="" reset=""
  if use_color; then bold=$'\e[1m' reset=$'\e[0m'; fi
  printf '%sUsage:%s ./bot.sh <number|name> [args]   (--yes skips confirmation)\n\n' "$bold" "$reset"
  for line in "${COMMANDS[@]}"; do
    IFS='|' read -r num name script flags desc <<<"$line"
    printf '%2s %-10s %-26s %s\n' "$num" "$name" "$flags" "$desc"
  done
}

find_command() {
  local line num name script flags desc
  for line in "${COMMANDS[@]}"; do
    IFS='|' read -r num name script flags desc <<<"$line"
    if [[ "$1" == "$num" || "$1" == "$name" ]]; then
      printf '%s\n' "$line"
      return 0
    fi
  done
  return 1
}

main() {
  local rest=() a0
  for a0 in "$@"; do
    if [[ "$a0" == "--yes" ]]; then YES=1; else rest+=("$a0"); fi
  done
  set -- "${rest[@]}"
  local first="${1:-help}"
  case "$first" in
    help | -h | --help)
      print_help
      exit 0
      ;;
  esac
  shift

  local line
  if ! line="$(find_command "$first")"; then
    print_help
    info "unknown command: $first"
    exit 2
  fi

  local num name script flags desc
  IFS='|' read -r num name script flags desc <<<"$line"

  local args=() want_help=0 fresh=0 a
  for a in "$@"; do
    case "$a" in
      --yes) YES=1 ;;
      --help | -h) want_help=1 ;;
      *)
        [[ "$a" == "--fresh" ]] && fresh=1
        args+=("$a")
        ;;
    esac
  done
  export YES="${YES:-}"

  local words
  read -r -a words <<<"$script"
  local path="$ROOT/scripts/${words[0]}"

  if ((want_help)); then
    printf '%s %s %s\n    %s\n' "$num" "$name" "$flags" "$desc"
    [[ -f "$path" ]] && bash "$path" "${words[@]:1}" --help
    exit 0
  fi

  # Destructive paths: ask only on a TTY, otherwise require --yes (exit 2).
  if [[ "$name" == "stop" ]] || [[ "$name" == "deploy" && $fresh -eq 1 ]]; then
    confirm "Really run '$name'?" || die 1 "aborted"
    export YES=1
  fi

  if [[ ! -f "$path" ]]; then
    die 2 "stack script missing: scripts/${words[0]} — this repo has no stack promoted yet (see TEMPLATE.md in the template repo)"
  fi
  exec bash "$path" "${words[@]:1}" "${args[@]}"
}

main "$@"

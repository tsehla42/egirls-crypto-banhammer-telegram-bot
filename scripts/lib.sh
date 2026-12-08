#!/usr/bin/env bash
# Shared helpers; source from every script. Sets ROOT to the repo root.
# stdout = results, stderr = progress. Never reads stdin unless is_tty.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

info() { printf '%s\n' "$*" >&2; }
warn() { printf 'warning: %s\n' "$*" >&2; }

# die CODE MSG…
die() {
  local code="$1"
  shift
  printf 'error: %s\n' "$*" >&2
  exit "$code"
}

is_tty() { [[ -t 0 && -t 1 ]]; }
use_color() { [[ -t 1 && -z "${NO_COLOR:-}" ]]; }

# confirm PROMPT — 0 if YES=1; asks only on a real terminal; otherwise refuses.
confirm() {
  [[ "${YES:-}" == "1" ]] && return 0
  if is_tty; then
    local reply
    read -r -p "$1 [y/N] " reply
    [[ "$reply" == [yY] || "$reply" == [yY][eE][sS] ]]
    return
  fi
  die 2 "refusing without --yes (no terminal)"
}

load_deploy_env() {
  unset DEPLOY_HOST DEPLOY_DIR DEPLOY_REMOTE DEPLOY_BRANCH
  if [[ -f "$ROOT/deploy.env" ]]; then
    # shellcheck disable=SC1091
    source "$ROOT/deploy.env"
  fi
  if [[ -z "${DEPLOY_HOST:-}" || -z "${DEPLOY_DIR:-}" ]]; then
    die 2 "deploy.env missing or incomplete: cp deploy.env.example deploy.env"
  fi
  if [[ "$DEPLOY_DIR" == "$HOME"/* ]]; then
    warn "DEPLOY_DIR expanded locally — quote it in deploy.env"
    DEPLOY_DIR="~/${DEPLOY_DIR#"$HOME"/}"
  fi
  DEPLOY_REMOTE="${DEPLOY_REMOTE:-origin}"
  DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
}

# remote CMD — one ssh argument; DEPLOY_DIR stays unquoted so ~ expands remotely.
remote() {
  ssh "$DEPLOY_HOST" "cd $DEPLOY_DIR && $*"
}

bot_name() {
  local n
  n="$(sed -n 's/^name:[[:space:]]*//p' "$ROOT/docker-compose.yml" | head -n1)"
  n="${n%%#*}"
  n="${n//[\"\' ]/}"
  printf '%s\n' "$n"
}

manifest_version() {
  local v=""
  if [[ -f "$ROOT/pyproject.toml" ]]; then
    v="$(sed -n 's/^version[[:space:]]*=[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/pyproject.toml" | head -n1)"
  elif [[ -f "$ROOT/package.json" ]]; then
    v="$(sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$ROOT/package.json" | head -n1)"
  fi
  printf '%s\n' "${v:-unknown}"
}

_TIMER_START=0
timer_start() { _TIMER_START="${EPOCHREALTIME//[.,]/}"; }
timer_end() {
  local now="${EPOCHREALTIME//[.,]/}" us ms
  us=$((now - _TIMER_START))
  ms=$((us / 1000))
  printf '%s: %d.%ds\n' "$1" $((ms / 1000)) $((ms % 1000 / 100)) >&2
}

# json_escape STR — escape backslash, quote and control whitespace for printf-built JSON.
json_escape() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\"/\\\"}"
  s="${s//$'\n'/\\n}"
  s="${s//$'\t'/\\t}"
  s="${s//$'\r'/\\r}"
  printf '%s' "$s"
}

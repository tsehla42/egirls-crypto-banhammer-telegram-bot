#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: up.sh [--fresh]   create bind mounts, then docker compose up -d --build"; }
fresh=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --fresh) fresh=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done
cd "$ROOT"
timer_start
[[ -f .env ]] || die 2 "missing .env — cp .env.example .env and fill it in"
mkdir -p data logs
GIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
export GIT_SHA
((fresh)) && docker compose build --no-cache
docker compose up -d --build
timer_end up

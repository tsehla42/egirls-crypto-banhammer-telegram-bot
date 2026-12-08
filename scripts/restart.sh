#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: restart.sh [--local]   docker compose restart (server by default)"; }
local_mode=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --local) local_mode=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done
if ((local_mode)); then
  cd "$ROOT"
  exec docker compose restart
fi
load_deploy_env
remote "docker compose restart"
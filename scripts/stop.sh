#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: stop.sh [--yes] [--local]   docker compose down (server by default)"; }
local_mode=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --local) local_mode=1 ;;
    --yes) YES=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done
export YES="${YES:-}"
if ((local_mode)); then
  confirm "Stop the local stack?" || die 1 "aborted"
  cd "$ROOT"
  exec docker compose down
fi
load_deploy_env
confirm "Stop the bot on $DEPLOY_HOST?" || die 1 "aborted"
remote "docker compose down"
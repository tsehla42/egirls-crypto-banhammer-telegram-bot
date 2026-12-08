#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: deploy.sh [--fresh] [--yes]   ssh to server: fetch, hard reset, then up"; }
fresh=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --fresh) fresh=1 ;;
    --yes) YES=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done
export YES="${YES:-}"
load_deploy_env
suffix=""
if ((fresh)); then
  confirm "Rebuild without cache and redeploy on $DEPLOY_HOST?" || die 1 "aborted"
  suffix=" --fresh"
fi
remote "git fetch $DEPLOY_REMOTE && git reset --hard $DEPLOY_REMOTE/$DEPLOY_BRANCH && ./bot.sh up$suffix"
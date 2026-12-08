#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: pull.sh logs|data   copy server logs/ or data/ into ./pulled/<date>/"; }
what=""
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    logs | data) what="$a" ;;
    *) usage >&2; die 2 "unknown argument: $a" ;;
  esac
done
[[ -n "$what" ]] || { usage >&2; die 2 "say what to pull: logs or data"; }
load_deploy_env
cd "$ROOT"
dest="pulled/$(date +%F)/$what/"
mkdir -p "$dest"
scp -r "$DEPLOY_HOST:$DEPLOY_DIR/$what/." "$dest"
info "pulled $what into $dest"
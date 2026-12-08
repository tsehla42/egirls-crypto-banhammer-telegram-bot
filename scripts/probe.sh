#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: probe.sh <file|->   run spam rules against a message batch (see AGENTS.md)"; }
case "${1:-}" in
  --help | -h) usage; exit 0 ;;
esac
cd "$ROOT"
exec npm run probe -- "$@"

#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: list-groups.sh   list the Telegram groups the bot is in"; }
case "${1:-}" in
  --help | -h) usage; exit 0 ;;
esac
cd "$ROOT"
exec npm run list-groups

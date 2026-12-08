#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: unban-test-user.sh   unban TEST_USER_ID from every group the bot is in"; }
case "${1:-}" in
  --help | -h) usage; exit 0 ;;
esac
cd "$ROOT"
exec npm run unban-test-user

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
  --help | -h)
    echo "usage: test.sh   bot.sh contract suite + typecheck + tests"
    exit 0
    ;;
esac
if [ -f scripts/tests/run.sh ]; then
  bash scripts/tests/run.sh
fi
npx tsc --noEmit && npm test

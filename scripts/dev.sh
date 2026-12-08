#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
  --help | -h)
    echo "usage: dev.sh   run the bot locally in the foreground with .env"
    exit 0
    ;;
esac
if [ ! -f .env ]; then
  echo "No .env found — run: cp .env.example .env  (and fill it in)" >&2
  exit 2
fi
exec npm run dev

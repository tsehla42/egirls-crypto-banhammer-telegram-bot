#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: logs.sh [-f] [-n N] [--local]   docker compose logs (server by default)"; }
local_mode=0 args=()
while (($#)); do
  case "$1" in
    --help | -h) usage; exit 0 ;;
    --local) local_mode=1 ;;
    -f) args+=(-f) ;;
    -n)
      [[ "${2:-}" =~ ^[0-9]+$ ]] || { usage >&2; die 2 "-n needs a number"; }
      args+=(-n "$2"); shift ;;
    *) usage >&2; die 2 "unknown option: $1" ;;
  esac
  shift
done

if ((local_mode)); then
  cd "$ROOT"
  exec docker compose logs "${args[@]}"
fi
load_deploy_env
remote "docker compose logs ${args[*]}"
#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: version.sh [--json] [--local]   manifest version + git sha, local vs server"; }
json=0 local_mode=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --json) json=1 ;;
    --local) local_mode=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done

((local_mode)) || load_deploy_env
version="$(manifest_version)"
sha="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)"
local_json="$(printf '{"version": "%s", "git_sha": "%s"}' "$(json_escape "$version")" "$(json_escape "$sha")")"

if ((local_mode)); then
  if ((json)); then echo "$local_json"; else echo "$version $sha"; fi
  exit 0
fi

server_json="$(remote "./bot.sh version --local --json")"
if ((json)); then
  printf '{"local": %s, "server": %s}\n' "$local_json" "$server_json"
else
  echo "local: $version $sha"
  echo "server: $server_json"
fi
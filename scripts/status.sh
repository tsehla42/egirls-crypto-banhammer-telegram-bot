#!/usr/bin/env bash
set -euo pipefail
# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

usage() { echo "usage: status.sh [--json] [--local]   container state, health, image commit vs checkout HEAD"; }
json=0 local_mode=0
for a in "$@"; do
  case "$a" in
    --help | -h) usage; exit 0 ;;
    --json) json=1 ;;
    --local) local_mode=1 ;;
    *) usage >&2; die 2 "unknown option: $a" ;;
  esac
done

if ((!local_mode)); then
  load_deploy_env
  remote "./bot.sh status --local$( ((json)) && echo ' --json')"
  exit
fi

bot="$(bot_name)"
state=missing health=none image_sha=unknown
if out="$(docker inspect -f '{{.State.Status}}|{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}|{{index .Config.Labels "git.sha"}}' "$bot" 2>/dev/null)"; then
  IFS='|' read -r state health image_sha <<<"$out"
  [[ -z "$image_sha" || "$image_sha" == "<no value>" ]] && image_sha=unknown
fi
head_sha="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || echo unknown)"
up_to_date=false
[[ "$image_sha" != unknown && "$image_sha" == "$head_sha" ]] && up_to_date=true

if ((json)); then
  printf '{"bot": "%s", "state": "%s", "health": "%s", "image_sha": "%s", "head_sha": "%s", "up_to_date": %s}\n' \
    "$(json_escape "$bot")" "$(json_escape "$state")" "$(json_escape "$health")" \
    "$(json_escape "$image_sha")" "$(json_escape "$head_sha")" "$up_to_date"
else
  printf '%s: %s (health: %s)\nimage %s, checkout %s%s\n' "$bot" "$state" "$health" "$image_sha" "$head_sha" \
    "$([[ $up_to_date == true ]] && echo ' — up to date' || echo ' — differs')"
fi
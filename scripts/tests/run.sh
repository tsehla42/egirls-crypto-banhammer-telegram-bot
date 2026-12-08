#!/usr/bin/env bash
# Runs every test_*.sh; each test_* function in a subshell with a fresh tmp ROOT copy.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$(cd "$HERE/../.." && pwd)"
FAKES="$HERE/fakes"
pass=0 fail=0

run_one() { # file fn
  local tmp
  tmp="$(mktemp -d)"
  (
    cd "$SRC" || exit 1
    for f in bot.sh scripts docker-compose.yml deploy.env.example .env.example; do
      cp -r "$f" "$tmp"/ || { echo "run.sh: required file missing: $f" >&2; exit 1; }
    done
    for f in pyproject.toml package.json; do [[ -f $f ]] && cp $f "$tmp"/; done
    cd "$tmp" || exit 1
    export ROOT="$tmp" FAKES FAKE_LOG="$tmp/.fake.log" PATH="$FAKES:$PATH"
    : >"$FAKE_LOG"
    # shellcheck disable=SC1091
    source "$HERE/assert.sh"
    # shellcheck disable=SC1090
    source "$1"
    set -e
    "$2"
  )
  local rc=$?
  rm -rf "$tmp"
  return $rc
}

for file in "$HERE"/test_*.sh; do
  [[ -f "$file" ]] || continue
  for fn in $(grep -o '^test_[A-Za-z0-9_]*' "$file"); do
    run_one "$file" "$fn" # plain call: "|| / if" would disable set -e in the test
    rc=$?
    if ((rc == 0)); then
      pass=$((pass + 1)); echo "  ok   $fn"
    else
      fail=$((fail + 1)); echo "  FAIL $fn"
    fi
  done
done
echo "$pass passed, $fail failed"
((fail == 0))

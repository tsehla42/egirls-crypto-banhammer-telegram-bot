#!/usr/bin/env bash
# Assertions; each returns 1 (failing the test) with a message on stderr.
_fail() { echo "    FAIL: $*" >&2; return 1; }

assert_eq() { [[ "$1" == "$2" ]] || _fail "${3:-assert_eq}: expected [$2] got [$1]"; }
assert_contains() { [[ "$1" == *"$2"* ]] || _fail "${3:-assert_contains}: [$2] not in [$1]"; }
assert_not_contains() { [[ "$1" != *"$2"* ]] || _fail "${3:-assert_not_contains}: [$2] found in [$1]"; }

# assert_exit CODE cmd… — runs cmd (stdin </dev/null); sets OUT (stdout) and ERR (stderr).
assert_exit() {
  local want="$1" rc=0 o e
  shift
  o="$(mktemp)" e="$(mktemp)"
  "$@" >"$o" 2>"$e" </dev/null || rc=$?
  OUT="$(cat "$o")" ERR="$(cat "$e")"
  rm -f "$o" "$e"
  [[ "$rc" == "$want" ]] || _fail "exit code: expected $want got $rc (cmd: $*; stderr: $ERR)"
}

assert_log_contains() { grep -qF -- "$1" "$FAKE_LOG" 2>/dev/null || _fail "fake log lacks [$1]; log: $(cat "$FAKE_LOG" 2>/dev/null)"; }
assert_log_empty() { [[ ! -s "$FAKE_LOG" ]] || _fail "fake log not empty: $(cat "$FAKE_LOG")"; }

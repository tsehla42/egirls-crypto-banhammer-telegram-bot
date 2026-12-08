#!/usr/bin/env bash
# EG-specific bot.sh commands (20+).

test_eg_commands_listed() {
  assert_exit 0 ./bot.sh
  assert_contains "$OUT" "20 probe"
  assert_contains "$OUT" "21 list-groups"
  assert_contains "$OUT" "22 unban-test-user"
}

test_eg_command_help() {
  local c
  for c in probe list-groups unban-test-user; do
    assert_exit 0 ./bot.sh "$c" --help
    assert_log_empty
  done
}

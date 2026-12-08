#!/usr/bin/env bash
# Tests run in a fresh tmp ROOT (cwd) with fakes first on PATH.

test_no_args_prints_help_exit0() {
  assert_exit 0 ./bot.sh
  assert_contains "$OUT" "1 status"
  assert_contains "$OUT" "11 dev"
}

test_no_stdin_never_blocks() {
  assert_exit 0 timeout 2 ./bot.sh
  assert_exit 2 timeout 2 ./bot.sh stop
  assert_contains "$ERR" "--yes"
  assert_exit 2 timeout 2 ./bot.sh nope
}

test_number_and_name_equivalent() {
  assert_exit 0 ./bot.sh 9 --local
  local a="$OUT"
  assert_exit 0 ./bot.sh version --local
  assert_eq "$OUT" "$a"
}

test_unknown_command_exit2() {
  assert_exit 2 ./bot.sh frobnicate
  assert_contains "$ERR" "unknown command"
  assert_contains "$OUT" "1 status"
}

test_cmd_help() {
  assert_exit 0 ./bot.sh deploy --help
  assert_contains "$OUT" "--fresh"
  assert_exit 0 ./bot.sh version --help
  assert_contains "$OUT" "--json"
}

test_no_color_when_piped() {
  assert_exit 0 ./bot.sh
  assert_not_contains "$OUT" $'\e['
}

test_botsh_does_not_need_dotenv() {
  [[ ! -e .env ]]
  assert_exit 0 ./bot.sh help
}

test_missing_stack_script_exit2() {
  rm -f scripts/test.sh scripts/dev.sh # a promoted stack provides them; this test needs them absent
  assert_exit 2 ./bot.sh test
  assert_contains "$ERR" "stack script missing"
  assert_contains "$ERR" "TEMPLATE.md in the template repo"
  assert_exit 2 ./bot.sh 11
  assert_contains "$ERR" "stack script missing"
}

test_stop_with_yes_passes_gate() {
  assert_exit 2 ./bot.sh stop --yes   # gate passed; stop.sh then needs deploy.env
  assert_not_contains "$ERR" "refusing"
  assert_contains "$ERR" "deploy.env"
}

test_stack_scripts_honor_help() {
  # timeout guards a regression from hanging the suite the way it would hang an agent
  assert_exit 0 timeout 10 bash scripts/test.sh --help
  assert_contains "$OUT" "usage"
  assert_exit 0 timeout 10 bash scripts/dev.sh --help
  assert_contains "$OUT" "usage"
}

test_lib_bot_name_and_version() {
  rm -f pyproject.toml package.json # a promoted stack ships a manifest; start without one
  source scripts/lib.sh
  assert_eq "$(ROOT=$PWD bot_name)" "egirls-crypto-banhammer-telegram-bot"
  assert_eq "$(manifest_version)" "unknown"
  printf '[project]\nversion = "1.2.3"\n' >pyproject.toml
  assert_eq "$(manifest_version)" "1.2.3"
  assert_exit 0 ./bot.sh version --local
  assert_contains "$OUT" "1.2.3 abc1234"
}

test_lib_load_deploy_env_missing() {
  assert_exit 2 bash -c 'source scripts/lib.sh; load_deploy_env'
  assert_contains "$ERR" "cp deploy.env.example deploy.env"
  assert_log_empty
}

test_yes_before_command() {
  assert_exit 2 ./bot.sh --yes stop   # gate passed; stop.sh then needs deploy.env
  assert_not_contains "$ERR" "refusing"
  assert_contains "$ERR" "deploy.env"
}

test_deploy_dir_tilde_stays_literal() {
  printf 'DEPLOY_HOST=my-server\nDEPLOY_DIR="~/projects/x"\n' >deploy.env
  assert_exit 0 bash -c 'source scripts/lib.sh; load_deploy_env; remote true'
  assert_log_contains 'cd ~/projects/x &&'
}

test_deploy_dir_unquoted_is_repaired() {
  printf 'DEPLOY_HOST=my-server\nDEPLOY_DIR=~/projects/x\n' >deploy.env
  assert_exit 0 bash -c 'source scripts/lib.sh; load_deploy_env; remote true'
  assert_contains "$ERR" "DEPLOY_DIR expanded locally"
  assert_log_contains 'cd ~/projects/x &&'
}

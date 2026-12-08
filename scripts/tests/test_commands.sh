#!/usr/bin/env bash
# Command scripts: status logs deploy up restart stop pull version.

_deploy_env() { printf 'DEPLOY_HOST=my-server\nDEPLOY_DIR="~/projects/x"\n' >deploy.env; }

test_missing_deploy_env_no_ssh() {
  local c
  for c in deploy logs status pull-logs pull-data restart stop version; do
    assert_exit 2 ./bot.sh "$c" --yes
    assert_contains "$ERR" "cp deploy.env.example deploy.env" "$c"
  done
  assert_log_empty
}

test_remote_command_shape() {
  printf 'DEPLOY_HOST=my-server\nDEPLOY_DIR="~/projects/x"\nDEPLOY_REMOTE=origin\nDEPLOY_BRANCH=main\n' >deploy.env
  assert_exit 0 ./bot.sh deploy
  assert_log_contains 'ssh my-server cd ~/projects/x && git fetch origin && git reset --hard origin/main && ./bot.sh up'
  assert_eq "$(wc -l <"$FAKE_LOG")" "1"
}

test_deploy_fresh_requires_yes() {
  _deploy_env
  assert_exit 2 ./bot.sh deploy --fresh
  assert_log_empty
  assert_exit 0 ./bot.sh deploy --fresh --yes
  assert_log_contains './bot.sh up --fresh'
  [[ "$(tail -n1 "$FAKE_LOG")" == *'./bot.sh up --fresh' ]] || _fail "line must end with up --fresh"
}

test_up_precreates_mount_dirs() {
  : >.env
  assert_exit 0 ./bot.sh up
  [[ -d data && -d logs ]] || _fail "data/logs dirs missing"
  assert_log_contains 'docker compose up -d --build'
  assert_not_contains "$(cat "$FAKE_LOG")" '--no-cache'
}

test_up_missing_env_exits_2() {
  assert_exit 2 ./bot.sh up
  assert_contains "$ERR" "missing .env — cp .env.example .env and fill it in"
  assert_log_empty
}

test_up_fresh_uses_no_cache() {
  : >.env
  assert_exit 0 ./bot.sh up --fresh
  assert_log_contains 'docker compose build --no-cache'
  assert_log_contains 'docker compose up -d --build'
}

test_status_json_shape() {
  export FAKE_DOCKER_OUT='running|healthy|abc1234'
  assert_exit 0 ./bot.sh status --local --json
  local j
  j="$(printf '%s' "$OUT" | python3 -c '
import json,sys
d=json.load(sys.stdin)
assert sorted(d)==sorted(["bot","state","health","image_sha","head_sha","up_to_date"]),d
print(d["bot"],d["state"],d["health"],d["image_sha"],d["head_sha"],d["up_to_date"])')"
  assert_eq "$j" "egirls-crypto-banhammer-telegram-bot running healthy abc1234 abc1234 True"
  assert_log_contains 'docker inspect'
  export FAKE_DOCKER_OUT='running|none|deadbee'
  assert_exit 0 ./bot.sh status --local --json
  assert_contains "$OUT" '"up_to_date": false'
  assert_contains "$OUT" '"health": "none"'
}

test_status_remote_one_ssh() {
  _deploy_env
  assert_exit 0 ./bot.sh status --json
  assert_log_contains 'ssh my-server cd ~/projects/x && ./bot.sh status --local --json'
  assert_eq "$(wc -l <"$FAKE_LOG")" "1"
}

test_logs_flags() {
  assert_exit 0 ./bot.sh logs -f -n 50 --local
  assert_log_contains 'docker compose logs -f -n 50'
  : >"$FAKE_LOG"
  _deploy_env
  assert_exit 0 ./bot.sh logs -n 5
  assert_log_contains 'ssh my-server cd ~/projects/x && docker compose logs -n 5'
}

test_restart_stop() {
  assert_exit 0 ./bot.sh restart --local
  assert_log_contains 'docker compose restart'
  assert_exit 0 ./bot.sh stop --local --yes
  assert_log_contains 'docker compose down'
  : >"$FAKE_LOG"
  _deploy_env
  assert_exit 0 ./bot.sh stop --yes
  assert_log_contains 'ssh my-server cd ~/projects/x && docker compose down'
  assert_exit 2 ./bot.sh stop
}

test_pull_dest_dated() {
  _deploy_env
  assert_exit 0 ./bot.sh pull-logs
  assert_log_contains "scp -r my-server:~/projects/x/logs/. pulled/$(date +%F)/logs/"
  assert_exit 0 ./bot.sh pull-data
  assert_log_contains "scp -r my-server:~/projects/x/data/. pulled/$(date +%F)/data/"
  [[ -d "pulled/$(date +%F)/logs" ]] || _fail "dest dir not created"
}

test_version_local_and_json() {
  printf '[project]\nversion = "1.2.3"\n' >pyproject.toml
  assert_exit 0 ./bot.sh version --local --json
  assert_eq "$(printf '%s' "$OUT" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["version"], d["git_sha"])')" "1.2.3 abc1234"
}

test_version_remote_both() {
  _deploy_env
  assert_exit 0 ./bot.sh version
  assert_contains "$OUT" "local:"
  assert_contains "$OUT" "server:"
  assert_log_contains 'ssh my-server cd ~/projects/x && ./bot.sh version --local --json'
}

test_help_each() {
  local c
  for c in status logs deploy up restart stop pull-logs pull-data version; do
    assert_exit 0 ./bot.sh "$c" --help
    assert_log_empty
  done
}

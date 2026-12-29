#!/usr/bin/env bash
# /opt/deploy/deploy-backend.sh - deploys process-management-backend and the chatbot MCP tools.
#
#   deploy-backend.sh <commit>          deploy that commit of main
#   deploy-backend.sh rollback          go back to the previous release
#   SKIP_MCP=1 deploy-backend.sh <commit>   first release only: MCP is not set up yet
#
# Runs as the user "deploy". Jenkins starts it through sudo.
set -Eeuo pipefail
umask 027
export HOME=/home/deploy PATH=/usr/local/bin:/usr/bin:/bin

BASE=/opt/confiengg
REPO=$BASE/repo
SHARED=$BASE/shared
RELEASES=$BASE/releases
BACKUPS=$BASE/backups
CURRENT=$BASE/current          # link to the live release
PREVIOUS=$BASE/previous        # link to the one before it
TOOLBOX=/opt/toolbox/node_modules/@toolbox-sdk/server-linux-x64/bin/toolbox
APP=process-management-backend # pm2 name
KEEP=5                         # releases and database backups to keep
SKIP_MCP=${SKIP_MCP:-0}

log()  { echo "[$(date +%H:%M:%S)] $*"; }
fail() { log "FAILED: $*"; exit 1; }
[ "$(id -un)" = deploy ] || fail "run this as the user deploy"

exec 9>"$BASE/deploy.lock"
flock -n 9 || fail "another deploy is running"

env_value() { sed -n "s/^$1=//p" "$SHARED/.env" | tail -1 | tr -d '\r' | sed -E "s/^(['\"])(.*)\1$/\2/"; }

# Asks an MCP server for its tools and runs one of them against the database.
# $1 = port, $2 = tools.yaml it should be serving
check_mcp() {
  node - "$1" "$(grep -c '^kind: tool[[:space:]]*$' "$2")" <<'JS'
const [port, expected] = process.argv.slice(2);
const rpc = async (method, params) => {
  const r = await fetch(`http://127.0.0.1:${port}/mcp`, { method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'MCP-Protocol-Version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const body = await r.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
};
(async () => {
  let tools, last;
  for (let i = 0; i < 15 && !tools; i++) {
    try { tools = (await rpc('tools/list', {})).tools; } catch (e) { last = e; await new Promise(r => setTimeout(r, 1000)); }
  }
  if (!tools) throw new Error('no answer: ' + last.message);
  if (tools.length !== Number(expected)) throw new Error(`${tools.length} tools, expected ${expected}`);
  const r = await rpc('tools/call', { name: 'dashboard-summary', arguments: {} });
  if (r.isError) throw new Error('dashboard-summary: ' + r.content[0].text);
  console.log(`MCP on port ${port}: ${tools.length} tools, database answers`);
})().catch(e => { console.error(`MCP on port ${port}: ${e.message}`); process.exit(1); });
JS
}

# Healthy = answers, AND the process that answers is the one from this release
check_backend() {
  local want pid
  want=$(readlink -f "$CURRENT")
  for _ in $(seq 1 30); do
    sleep 2
    pid=$(pm2 pid "$APP" | tail -1)
    if [ -n "$pid" ] && [ "$pid" != 0 ] && [ "$(readlink -f "/proc/$pid/cwd")" = "$want" ] \
       && ss -ltnpH 'sport = :3000' | grep -q "pid=$pid," \
       && curl -fsS -m 5 http://127.0.0.1:3000/auth/healthCheck >/dev/null; then
      log "Backend is healthy (pid $pid)"; return 0
    fi
  done
  log "Backend is not healthy. Last log lines:"; pm2 logs "$APP" --nostream --lines 40 || true
  return 1
}

# Makes $1 the live release and restarts both services
activate() {
  ln -sfn "$1" "$CURRENT.new" && mv -Tf "$CURRENT.new" "$CURRENT" || return 1
  if [ "$SKIP_MCP" != 1 ]; then
    sudo -n /usr/bin/systemctl restart confiengg-mcp || return 1
    check_mcp 5000 "$1/tools.yaml" || return 1
  fi
  pm2 delete "$APP" >/dev/null 2>&1 || true
  (cd "$1" && pm2 start dist/main.js --name "$APP" --cwd "$1" --time 9>&-) >/dev/null || return 1
  check_backend || return 1
  pm2 save >/dev/null
}

# ---------------------------------------------------------------- rollback
if [ "${1:-}" = rollback ]; then
  old=$(readlink -e "$PREVIOUS" || true); now=$(readlink -e "$CURRENT" || true)
  [ -n "$old" ] && [ -d "$old" ] && [ "$old" != "$now" ] || fail "there is no previous release"
  log "Rolling back to $(basename "$old")"
  activate "$old" || fail "rollback did not become healthy"
  ln -sfn "$now" "$PREVIOUS"
  log "Rolled back. The database was not changed."
  exit 0
fi

# ---------------------------------------------------------------- deploy
SHA=${1:-}
[[ $SHA =~ ^[0-9a-f]{40}$ ]] || fail "usage: deploy-backend.sh <40-character commit> | rollback"
for f in .env firebase-service-account.json; do [ -s "$SHARED/$f" ] || fail "$SHARED/$f is missing"; done

git -C "$REPO" fetch --quiet origin main
git -C "$REPO" merge-base --is-ancestor "$SHA" origin/main || fail "$SHA is not on main"

REL=$RELEASES/$SHA
LIVE=$(readlink -e "$CURRENT" || true)
[ "$REL" != "$LIVE" ] || { log "$SHA is already live"; exit 0; }

log "1/6 Preparing release $SHA"
rm -rf "$REL"; mkdir -p "$REL"
trap 'rm -rf "$REL"; log "Stopped before going live. The running version was not touched."' ERR
git -C "$REPO" archive "$SHA" | tar -x -C "$REL"
rm -rf "$REL/.env" "$REL/uploads" "$REL/images"
ln -s "$SHARED/.env"    "$REL/.env"
ln -s "$SHARED/uploads" "$REL/uploads"
ln -s "$SHARED/images"  "$REL/images"
install -m 600 "$SHARED/firebase-service-account.json" "$REL/src/firebase-service-account.json"

log "2/6 Installing packages, testing, building"
cd "$REL"
npm ci --no-audit --no-fund --loglevel=error
npm test
npm run build
[ -f dist/main.js ]
npm prune --omit=dev --no-audit --no-fund --loglevel=error

if [ "$SKIP_MCP" = 1 ]; then
  log "3/6 Skipping the MCP check (SKIP_MCP=1)"
else
  log "3/6 Trying the new tools.yaml on port 5001"
  ( set -a; . "$SHARED/chatbot.env"; set +a
    exec "$TOOLBOX" --config "$REL/tools.yaml" --address 127.0.0.1 --port 5001 --disable-reload 9>&- ) >"$BASE/mcp-check.log" 2>&1 &
  trial=$!
  if ! check_mcp 5001 "$REL/tools.yaml"; then
    kill "$trial" 2>/dev/null || true; tail -5 "$BASE/mcp-check.log"; false
  fi
  kill "$trial"; wait "$trial" 2>/dev/null || true
fi

log "4/6 Backing up the database"
dump=$BACKUPS/$(date +%Y%m%d-%H%M%S)-before-${SHA:0:8}.dump
PGPASSWORD=$(env_value PG_PASSWORD) pg_dump -Fc -h "$(env_value PG_HOST)" -p "$(env_value PG_PORT)" \
  -U "$(env_value PG_USERNAME)" -d "$(env_value PG_DB)" -f "$dump"
log "    $dump ($(du -h "$dump" | cut -f1))"

log "5/6 Going live"
trap - ERR
if ! activate "$REL"; then
  if [ -n "$LIVE" ] && [ -d "$LIVE" ]; then
    log "The new release is not healthy. Going back to $(basename "$LIVE")"
    if activate "$LIVE"; then fail "$SHA was rolled back. The previous version is running."; fi
    fail "$SHA failed AND the rollback failed. The backend may be DOWN."
  fi
  fail "$SHA is not healthy, and there is no earlier release to go back to"
fi
[ -z "$LIVE" ] || ln -sfn "$LIVE" "$PREVIOUS"

log "6/6 Removing old releases and backups"
prev=$(readlink -e "$PREVIOUS" || true)
ls -1dt "$RELEASES"/*/ | sed 's#/$##' | tail -n +$((KEEP + 1)) | while read -r d; do
  [ "$d" = "$REL" ] || [ "$d" = "$prev" ] || rm -rf "$d"
done
ls -1t "$BACKUPS"/*.dump | tail -n +$((KEEP + 1)) | xargs -r rm -f
log "Deployed $SHA"

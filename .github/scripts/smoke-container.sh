#!/usr/bin/env bash
# Synthetic-only, isolated container probe. No actual deployment config.
set -euo pipefail
image="${1:?expected image reference}"
name="ng-tep-ci-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-0}-$$"
cleanup() {
  result=$?
  if (( result != 0 )); then
    docker logs --tail 100 "$name" >&2 || true
  fi
  docker rm -f "$name" >/dev/null 2>&1 || true
  exit "$result"
}
trap cleanup EXIT

# This also verifies startup with a writable data mount under the deployed UID.
docker run -d --name "$name" --platform linux/amd64 \
  --user 568:568 --read-only --cap-drop ALL --security-opt no-new-privileges \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=16m,mode=1777 \
  --tmpfs /data:rw,noexec,nosuid,nodev,size=16m,uid=568,gid=568,mode=0700 \
  -e NGTEP_USER=smoke \
  -e NGTEP_PASSWORD=smoke_test_passphrase_123456 \
  -e NGTEP_PUBLIC_ORIGIN=https://example.invalid \
  -e NGTEP_PORT=8080 \
  -p 127.0.0.1::8080 "$image" >/dev/null

endpoint="$(docker port "$name" 8080/tcp)"
if [[ ! "$endpoint" =~ ^127\.0\.0\.1:[0-9]+$ ]]; then
  echo 'Unexpected smoke-test endpoint' >&2
  exit 1
fi
url="http://$endpoint"
ready=false
for attempt in $(seq 1 60); do
  if curl --silent --fail --max-time 2 "$url/healthz" >/dev/null; then
    ready=true
    break
  fi
  docker inspect --format '{{.State.Running}}' "$name" | grep -Fxq true || break
  sleep 1
done
[[ "$ready" == true ]] || { echo 'Container did not become healthy' >&2; exit 1; }

# Anonymous users may see health only. Normal entry point must be protected.
unauth_status="$(curl --silent --show-error --max-time 10 -o /dev/null -w '%{http_code}' "$url/")"
[[ "$unauth_status" == 401 ]] || { echo "Anonymous root returned $unauth_status" >&2; exit 1; }
bad_auth="$(curl --silent --show-error --max-time 10 -o /dev/null -w '%{http_code}' -u smoke:wrong "$url/")"
[[ "$bad_auth" == 401 ]] || { echo "Wrong password returned $bad_auth" >&2; exit 1; }

# Verify HTML and the actual static application bundles can load.
curl --fail --silent --show-error --max-time 10 -u smoke:smoke_test_passphrase_123456 "$url/" | grep -F 'Новый город' >/dev/null
curl --fail --silent --show-error --max-time 10 -u smoke:smoke_test_passphrase_123456 "$url/release.js" | grep -F 'NGRelease' >/dev/null
[[ "$(docker exec "$name" id -u)" == 568 ]]
[[ "$(docker exec "$name" id -g)" == 568 ]]
docker exec "$name" python -c "from pathlib import Path; p=Path('/data/.ci-probe'); p.write_text('ok'); assert p.read_text()=='ok'; p.unlink()"

echo 'Container smoke check passed (health, authorization, application, UID/GID, data write).'

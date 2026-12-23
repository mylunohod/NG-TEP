#!/usr/bin/env bash
set -euo pipefail

[[ "${GITHUB_REF:-}" == refs/heads/main ]] || { echo 'Only main can publish' >&2; exit 1; }
[[ "${GITHUB_REPOSITORY:-}" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || exit 1
image="ghcr.io/${GITHUB_REPOSITORY,,}"
[[ "${GITHUB_SHA:-}" =~ ^[a-f0-9]{40}$ ]] || { echo 'Invalid workflow commit SHA' >&2; exit 1; }
[[ "${GITHUB_EVENT_NAME:-}" == push || "${GITHUB_EVENT_NAME:-}" == workflow_dispatch ]] || exit 1
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

# Read a registry tag. Status 3 means definite absence; other failures must not
# overwrite a potentially existing SHA (network/auth/unknown errors fail closed).
lookup_digest() {
  local reference="$1" tries="${2:-1}" msg result i
  for ((i=1; i<=tries; i++)); do
    if msg="$(docker buildx imagetools inspect --format '{{.Manifest.Digest}}' "$reference" 2>&1)"; then
      if [[ "$msg" =~ ^sha256:[a-f0-9]{64}$ ]]; then
        printf '%s\n' "$msg"
        return 0
      fi
      echo 'Registry returned an unexpected digest' >&2
      return 1
    fi
    # GHCR/Buildx use manifest unknown, name unknown or explicit not found
    # for missing image tags. Never accept access denial or transport errors.
    result="${msg,,}"
    if [[ "$result" =~ (unauthorized|denied|forbidden|timeout|connection|tls) ]]; then
      echo "Could not safely read registry reference: $msg" >&2
      return 1
    fi
    if [[ "$result" =~ (manifest[[:space:]_-]+unknown|name[[:space:]_-]+unknown|404[[:space:]]+not[[:space:]]+found|:[[:space:]]*not[[:space:]]+found$) ]]; then
      if (( i < tries )); then sleep 2; continue; fi
      return 3
    fi
    echo "Could not safely read registry reference: $msg" >&2
    return 1
  done
}

read_required_digest() {
  local digest
  if ! digest="$(lookup_digest "$1" 5)"; then
    echo "Required registry image absent or unreadable: $1" >&2
    return 1
  fi
  printf '%s\n' "$digest"
}

check_revision() {
  local reference="$1" sha="$2" actual
  actual="$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$reference")"
  [[ "$actual" == "$sha" ]] || { echo "Image revision does not match expected SHA $sha" >&2; return 1; }
}

pull_and_smoke() {
  local digest="$1" sha="$2" reference="$image@$1"
  docker pull --platform linux/amd64 "$reference"
  check_revision "$reference" "$sha"
  bash "$script_dir/smoke-container.sh" "$reference"
}

promote() {
  local digest="$1" sha="$2" observed
  docker buildx imagetools create --prefer-index=false --tag "$image:stable" "$image@$digest"
  observed="$(read_required_digest "$image:stable")"
  [[ "$observed" == "$digest" ]] || { echo 'Stable digest verification failed' >&2; return 1; }
  {
    echo '### GHCR publication'
    echo
    printf -- '- SHA: `%s`\n' "$sha"
    printf -- '- Digest: `%s`\n' "$digest"
    printf -- '- Image: `%s:stable`\n' "$image"
  } | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

if [[ "$GITHUB_EVENT_NAME" == workflow_dispatch ]]; then
  sha="${ROLLBACK_SHA:-}"
  [[ "$sha" =~ ^[a-f0-9]{40}$ ]] || { echo 'Enter the complete lowercase commit SHA' >&2; exit 1; }
  digest="$(read_required_digest "$image:$sha")"
  pull_and_smoke "$digest" "$sha"
  # No rebuild, no changes to main, no SHA tag modification.
  promote "$digest" "$sha"
  exit 0
fi

sha="$GITHUB_SHA"
tag="$image:$sha"
if digest="$(lookup_digest "$tag" 2)"; then
  echo "SHA already exists; verifying the stored digest instead of rebuilding"
  pull_and_smoke "$digest" "$sha"
else
  status=$?
  [[ "$status" == 3 ]] || exit "$status"
  docker build --platform linux/amd64 \
    --label "org.opencontainers.image.source=https://github.com/$GITHUB_REPOSITORY" \
    --label "org.opencontainers.image.revision=$sha" \
    --tag "$tag" .
  check_revision "$tag" "$sha"
  bash "$script_dir/smoke-container.sh" "$tag"
  # Recheck after the build to avoid replacing an independently published SHA.
  if appeared="$(lookup_digest "$tag" 2)"; then
    echo 'SHA appeared during the build; refusing to overwrite it' >&2
    exit 1
  else
    status=$?
    [[ "$status" == 3 ]] || exit "$status"
  fi
  docker push "$tag"
  digest="$(read_required_digest "$tag")"
  # Test the artifact actually retrievable from GHCR before stable is changed.
  pull_and_smoke "$digest" "$sha"
fi

# An older queued push should still leave its own tested image, but not move
# stable backwards over a newer main. An explicit rollback is handled above.
main_sha="$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)"
[[ "$main_sha" =~ ^[a-f0-9]{40}$ ]] || { echo 'Cannot verify current main SHA' >&2; exit 1; }
if [[ "$sha" != "$main_sha" ]]; then
  printf 'Saved %s at %s; main advanced, stable untouched.\n' "$tag" "$digest" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
  exit 0
fi
promote "$digest" "$sha"

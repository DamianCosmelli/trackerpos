#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PACKAGE_DIR="$(cd -- "$SCRIPT_DIR/.." && pwd)"
IMAGE_ARCHIVE="$PACKAGE_DIR/images/trackerpos-amd64.tar.gz"
IMAGE="trackerpos:vps-amd64"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker CLI is required to load the TrackerPOS image." >&2
  exit 1
fi

if [[ ! -f "$IMAGE_ARCHIVE" ]]; then
  echo "TrackerPOS image archive not found: $IMAGE_ARCHIVE" >&2
  exit 1
fi

docker load --input "$IMAGE_ARCHIVE"

if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "Expected image $IMAGE was not found after loading the archive." >&2
  exit 1
fi

actual_architecture="$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$IMAGE")"
if [[ "$actual_architecture" != "linux/amd64" ]]; then
  echo "Expected $IMAGE to target linux/amd64, found $actual_architecture." >&2
  exit 1
fi

printf 'Loaded and verified %s\n' "$IMAGE"

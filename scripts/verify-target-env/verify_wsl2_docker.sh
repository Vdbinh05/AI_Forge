#!/usr/bin/env bash
# Lightweight WSL2 Ubuntu + Docker + NVIDIA Container Toolkit probe for AI Forge V3 (3 LOCAL_WSL2_DOCKER lessons + 3 conceptual MCQs).
# Does NOT pull multi-GB images automatically unless --run-hello is passed.
set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo '{"status":"NOT_RUN","reason":"docker CLI not installed in current environment"}'
  exit 2
fi

if ! docker info >/dev/null 2>&1; then
  echo '{"status":"BLOCKED","reason":"docker daemon not reachable (start Docker Desktop WSL2 integration)"}'
  exit 2
fi

SERVER_VER="$(docker version --format '{{.Server.Version}}' 2>/dev/null || echo 'unknown')"
RUNTIMES="$(docker info --format '{{json .Runtimes}}' 2>/dev/null || echo '{}')"

if [[ "${1:-}" == "--build-rag-smoke" ]]; then
  TMP_CTX="$(mktemp -d)"
  trap 'rm -rf "$TMP_CTX"' EXIT
  cat >"$TMP_CTX/Dockerfile" <<'DOCKER'
FROM python:3.13-slim AS runtime
RUN useradd -m appuser
USER appuser
WORKDIR /app
CMD ["python3", "-c", "import sys, uid_check; print('NON_ROOT_OK')" ]
DOCKER
  cat >"$TMP_CTX/uid_check.py" <<'PY'
import os
assert os.getuid() != 0, "Container must not run as root"
PY
  sed -i 's/CMD .*/COPY uid_check.py \/app\/uid_check.py\nCMD ["python3", "-c", "import uid_check; print(\x27WSL2_DOCKER_NONROOT_VERIFIED\x27)"]/' "$TMP_CTX/Dockerfile"
  docker build -q -t aiforge-smoke:local "$TMP_CTX" >/dev/null
  OUT="$(docker run --rm aiforge-smoke:local)"
  docker image rm -f aiforge-smoke:local >/dev/null 2>&1 || true
  echo "{\"status\":\"VERIFIED\",\"docker_server\":\"$SERVER_VER\",\"smoke_output\":\"$OUT\"}"
else
  echo "{\"status\":\"DAEMON_READY\",\"docker_server\":\"$SERVER_VER\",\"runtimes\":$RUNTIMES,\"hint\":\"Pass --build-rag-smoke on WSL2 host to run non-root container smoke check\"}"
fi

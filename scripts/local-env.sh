#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

MODE="${1:-up}"

ensure_env() {
  if [[ ! -f "$ROOT_DIR/.env" ]]; then
    echo "→ .env not found; copying from .env.example"
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  fi
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
}

ensure_docker() {
  if [[ -S /var/run/docker.sock ]] && docker info >/dev/null 2>&1; then
    return 0
  fi

  local docker_desktop="/mnt/c/Program Files/Docker/Docker/Docker Desktop.exe"
  if [[ -x "$docker_desktop" || -f "$docker_desktop" ]] && command -v powershell.exe >/dev/null 2>&1; then
    echo "→ Docker daemon not running; starting Docker Desktop on Windows..."
    powershell.exe -NoProfile -Command "Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'" >/dev/null 2>&1 || true

    local waited=0
    local max_wait=90
    while (( waited < max_wait )); do
      if [[ -S /var/run/docker.sock ]] && docker info >/dev/null 2>&1; then
        echo "✓ Docker is ready (${waited}s)"
        return 0
      fi
      sleep 2
      waited=$((waited + 2))
    done

    echo "✗ Timed out waiting for Docker Desktop (${max_wait}s). Make sure WSL2 integration is enabled." >&2
    exit 1
  fi

  echo "✗ Docker daemon is not running (/var/run/docker.sock missing). Start Docker and retry." >&2
  exit 1
}

teardown_all() {
  echo ""
  echo "→ Tearing down Docker containers, volumes, and images..."
  docker compose down -v --rmi all
  echo "✓ Cleanup complete."
}

teardown_containers() {
  echo "→ Stopping and removing Docker containers and volumes..."
  docker compose down -v
  echo "✓ Containers and volumes removed."
}

start_stack_and_web() {
  local ephemeral="${1:-false}"

  ensure_env
  ensure_docker

  if [[ "$ephemeral" == "true" ]]; then
    trap teardown_all EXIT INT TERM
  fi

  echo "→ Starting local services (postgres + rustfs)..."
  docker compose up -d --wait

  echo "→ Applying Drizzle migrations..."
  pnpm --filter @tranki/db db:migrate

  echo ""
  echo "✓ Local environment ready on branch: $(git rev-parse --abbrev-ref HEAD)"
  echo "  App:            http://localhost:3000"
  echo "  Health / Ready: http://localhost:3000/api/readyz"
  echo "  RustFS Console: http://localhost:9001"
  if [[ "$ephemeral" == "true" ]]; then
    echo "  Press Ctrl+C to stop and tear down containers, volumes, and images."
  else
    echo "  Run 'pnpm local:clean' when done to remove containers, volumes, and images."
  fi
  echo ""

  pnpm --filter @tranki/web dev
}

case "$MODE" in
  up)
    start_stack_and_web "false"
    ;;
  ephemeral)
    start_stack_and_web "true"
    ;;
  down)
    ensure_docker
    teardown_containers
    ;;
  clean)
    ensure_docker
    teardown_all
    ;;
  *)
    echo "Usage: $0 {up|ephemeral|down|clean}" >&2
    exit 1
    ;;
esac

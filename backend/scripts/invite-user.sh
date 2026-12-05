#!/usr/bin/env bash
set -euo pipefail

# Allowlist an email and create an account on the invite-only LuminaRead backend.
# Works automatically against K3s (`kubectl`) or local Docker Compose (`backend/.env`).
#
# Usage: ./backend/scripts/invite-user.sh <email> [temporary-password]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
EMAIL="${1:-}"
PASSWORD="${2:-}"
MODE="${LUMINA_TARGET:-k3s}"
NS="luminaread"

if [ -z "$EMAIL" ]; then
  echo "Usage: $0 <email> [password]"
  exit 1
fi

EMAIL_LOWER="$(printf '%s' "$EMAIL" | tr '[:upper:]' '[:lower:]' | xargs)"
if [ -z "$PASSWORD" ]; then
  PASSWORD="$(openssl rand -base64 16 | tr -d '\n/+=' | head -c 20)"
  GENERATED_PW=true
else
  GENERATED_PW=false
fi

if [ -f "${ROOT_DIR}/backend/.env" ]; then
  # shellcheck disable=SC1091
  set -a && source "${ROOT_DIR}/backend/.env" && set +a
fi

if [ -z "${SERVICE_ROLE_KEY:-}" ]; then
  echo "Error: SERVICE_ROLE_KEY is missing. Generate or source backend/.env first."
  exit 1
fi

echo "Allowlisting ${EMAIL_LOWER} in public.invited_emails..."
SQL="INSERT INTO public.invited_emails (email) VALUES ('${EMAIL_LOWER//\'/\'\'}') ON CONFLICT (email) DO NOTHING;"
if [ "$MODE" = "docker" ]; then
  docker compose -f "${ROOT_DIR}/docker/compose.yaml" exec -T db \
    psql -v ON_ERROR_STOP=1 -U supabase_admin -d postgres -c "$SQL"
  AUTH_HOST="${SUPABASE_PUBLIC_URL:-http://localhost:8000}"
else
  kubectl -n "$NS" exec statefulset/db -- \
    psql -v ON_ERROR_STOP=1 -U supabase_admin -d postgres -c "$SQL"
  AUTH_HOST="${SUPABASE_PUBLIC_URL:-http://127.0.0.1:8000}"
fi

echo "Provisioning confirmed GoTrue user at ${AUTH_HOST}..."
PAYLOAD="$(node -e 'process.stdout.write(JSON.stringify({email: process.argv[1], password: process.argv[2], email_confirm: true}))' "$EMAIL_LOWER" "$PASSWORD")"

curl -fsS -X POST "${AUTH_HOST%/}/auth/v1/admin/users" \
  -H "apikey: ${SERVICE_ROLE_KEY}" \
  -H "Authorization: Bearer ${SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" >/dev/null

echo "Invited user provisioned: ${EMAIL_LOWER}"
if [ "$GENERATED_PW" = "true" ]; then
  echo "Generated initial password: ${PASSWORD}"
fi

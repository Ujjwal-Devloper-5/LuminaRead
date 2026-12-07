#!/usr/bin/env bash
set -euo pipefail

# Idempotently sync DB/Kong ConfigMaps from docker/volumes and deploy LuminaRead to K3s.
# Usage: ./backend/scripts/deploy-k3s.sh [local-vm|cloud] [public-url]

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OVERLAY="${1:-local-vm}"
PUBLIC_URL="${2:-}"
NS="luminaread"

case "$OVERLAY" in
  local-vm|cloud) ;;
  *) echo "Error: overlay must be 'local-vm' or 'cloud' (got '$OVERLAY')."; exit 1 ;;
esac

command -v kubectl >/dev/null 2>&1 || { echo "Error: kubectl is required."; exit 1; }

if [ ! -f "${ROOT_DIR}/backend/k3s/base/secret.yaml" ]; then
  echo "No backend/k3s/base/secret.yaml found — generating secrets first..."
  bash "${ROOT_DIR}/backend/scripts/generate-secrets.sh" "${PUBLIC_URL:-http://localhost:3000}"
fi

kubectl create namespace "$NS" --dry-run=client -o yaml | kubectl apply -f -

# Apply generated secrets directly (secret.yaml stays gitignored out of kustomize track)
kubectl -n "$NS" apply -f "${ROOT_DIR}/backend/k3s/base/secret.yaml"

# Build ConfigMaps directly from single-source-of-truth files in docker/volumes/
kubectl -n "$NS" create configmap luminaread-db-init \
  --from-file=99-roles.sql="${ROOT_DIR}/docker/volumes/db/roles.sql" \
  --from-file=99-jwt.sql="${ROOT_DIR}/docker/volumes/db/jwt.sql" \
  --from-file=100-schema.sql="${ROOT_DIR}/docker/volumes/db/init/schema.sql" \
  --from-file=enable-invite-only.sql="${ROOT_DIR}/backend/sql/enable-invite-only.sql" \
  --dry-run=client -o yaml | kubectl apply -f -

kubectl -n "$NS" create configmap luminaread-db-migrations \
  --from-file="${ROOT_DIR}/docker/volumes/db/migrations" \
  --from-file=zz-luminaread-migrations.sh="${ROOT_DIR}/docker/volumes/db/apply-migrations.sh" \
  --dry-run=client -o yaml | kubectl apply -f -

kubectl -n "$NS" create configmap luminaread-kong-config \
  --from-file=kong.yml="${ROOT_DIR}/docker/volumes/api/kong.yml" \
  --dry-run=client -o yaml | kubectl apply -f -

if [ -n "$PUBLIC_URL" ]; then
  kubectl -n "$NS" create configmap luminaread-public-override \
    --from-literal=SITE_URL="$PUBLIC_URL" \
    --from-literal=API_BASE_URL="$PUBLIC_URL" \
    --from-literal=API_EXTERNAL_URL="$PUBLIC_URL" \
    --from-literal=SUPABASE_PUBLIC_URL="$PUBLIC_URL" \
    --from-literal=S3_PUBLIC_ENDPOINT="$PUBLIC_URL" \
    --from-literal=ADDITIONAL_REDIRECT_URLS="${PUBLIC_URL}/**,luminaread://auth-callback" \
    --from-literal=ALLOWED_ORIGINS="${PUBLIC_URL},tauri://localhost,http://tauri.localhost,https://tauri.localhost" \
    --dry-run=client -o yaml | kubectl apply -f -
fi

echo "Applying Kustomize overlay: backend/k3s/overlays/${OVERLAY}"
kubectl apply -k "${ROOT_DIR}/backend/k3s/overlays/${OVERLAY}"

echo "Waiting for Postgres..."
kubectl -n "$NS" rollout status statefulset/db --timeout=180s

echo "Applying database migrations + invite-only guard..."
kubectl -n "$NS" exec statefulset/db -- env POSTGRES_HOST=/var/run/postgresql sh /luminaread-migrations/zz-luminaread-migrations.sh
kubectl -n "$NS" exec statefulset/db -- psql -v ON_ERROR_STOP=1 -U supabase_admin -d postgres -f /opt/luminaread/enable-invite-only.sql

echo "Waiting for remaining backend workloads..."
kubectl -n "$NS" rollout status deployment/gotrue --timeout=180s
kubectl -n "$NS" rollout status deployment/postgrest --timeout=180s
kubectl -n "$NS" rollout status deployment/kong --timeout=180s
kubectl -n "$NS" rollout status statefulset/minio --timeout=180s
kubectl -n "$NS" rollout status deployment/luminaread-server --timeout=180s

echo "Deployment complete. Add invited users with: ./backend/scripts/invite-user.sh <email> <password>"

#!/usr/bin/env bash
set -euo pipefail

# Generate cryptographic secrets and Supabase HS256 JWTs (ANON_KEY + SERVICE_ROLE_KEY)
# for either Docker Compose (`docker/.env`) or K3s (`backend/.env` + `secret.yaml`).

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKEND_DIR="${ROOT_DIR}/backend"
PUBLIC_URL="${1:-${PUBLIC_URL:-http://localhost:3000}}"
OUT_ENV="${BACKEND_DIR}/.env"
OUT_SECRET="${BACKEND_DIR}/k3s/base/secret.yaml"

command -v node >/dev/null 2>&1 || { echo "Error: node is required to generate HS256 JWTs."; exit 1; }
command -v openssl >/dev/null 2>&1 || { echo "Error: openssl is required."; exit 1; }

POSTGRES_PASSWORD="$(openssl rand -hex 24)"
JWT_SECRET="$(openssl rand -hex 32)"
MINIO_ROOT_PASSWORD="$(openssl rand -hex 24)"

sign_jwt() {
  local role="$1"
  local secret="$2"
  node -e '
    const crypto = require("node:crypto");
    const [role, secret] = process.argv.slice(1);
    const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 60 * 60 * 24 * 365 * 5;
    const header = b64url({ alg: "HS256", typ: "JWT" });
    const payload = b64url({ iss: "supabase", role, iat, exp });
    const sig = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
    process.stdout.write(`${header}.${payload}.${sig}`);
  ' "$role" "$secret"
}

ANON_KEY="$(sign_jwt "anon" "$JWT_SECRET")"
SERVICE_ROLE_KEY="$(sign_jwt "service_role" "$JWT_SECRET")"

cat > "$OUT_ENV" <<EOF
# Auto-generated LuminaRead private backend configuration (gitignored).
PUBLIC_BASE_URL=${PUBLIC_URL}
SITE_URL=${PUBLIC_URL}
API_EXTERNAL_URL=${PUBLIC_URL}
SUPABASE_PUBLIC_URL=${PUBLIC_URL}
S3_PUBLIC_ENDPOINT=${PUBLIC_URL}
ALLOWED_ORIGINS=${PUBLIC_URL},tauri://localhost,http://tauri.localhost,https://tauri.localhost
ADDITIONAL_REDIRECT_URLS=${PUBLIC_URL}/**,luminaread://auth-callback

POSTGRES_HOST=db
POSTGRES_PORT=5432
POSTGRES_DB=postgres
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}

JWT_EXPIRY=3600
JWT_SECRET=${JWT_SECRET}
ANON_KEY=${ANON_KEY}
SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}

DISABLE_SIGNUP=true
ENABLE_EMAIL_SIGNUP=true
ENABLE_EMAIL_AUTOCONFIRM=true
ENABLE_ANONYMOUS_USERS=false
PGRST_DB_SCHEMAS=public,graphql_public

OBJECT_STORAGE_TYPE=s3
S3_BUCKET_NAME=luminaread-files
MINIO_ROOT_USER=luminareadadmin
MINIO_ROOT_PASSWORD=${MINIO_ROOT_PASSWORD}
SELF_HOSTED=true
EOF

cat > "$OUT_SECRET" <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: luminaread-secrets
  namespace: luminaread
type: Opaque
stringData:
  POSTGRES_PASSWORD: "${POSTGRES_PASSWORD}"
  JWT_SECRET: "${JWT_SECRET}"
  ANON_KEY: "${ANON_KEY}"
  SERVICE_ROLE_KEY: "${SERVICE_ROLE_KEY}"
  MINIO_ROOT_USER: "luminareadadmin"
  MINIO_ROOT_PASSWORD: "${MINIO_ROOT_PASSWORD}"
  SMTP_USER: ""
  SMTP_PASS: ""
EOF

echo "Generated:"
echo "  - ${OUT_ENV}"
echo "  - ${OUT_SECRET}"
echo "Keep both files private (they are gitignored)."

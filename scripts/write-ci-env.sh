#!/usr/bin/env bash
set -euo pipefail

# Shared CI environment writer for verify and build jobs.
# Keeps all optional OAuth / backend build vars consistent across every OS target.

out_file="${1:-apps/luminaread-app/.env.local}"

{
  echo "NEXT_PUBLIC_SELF_HOSTED=true"
  echo "NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS=${NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS:-gdrive,webdav,s3,onedrive,icloud}"
  echo "NEXT_PUBLIC_SYNC_FOLDER_NAME=${NEXT_PUBLIC_SYNC_FOLDER_NAME:-LuminaRead}"

  for var_name in \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID \
    NEXT_PUBLIC_MICROSOFT_CLIENT_ID \
    NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_API_BASE_URL \
    SENTRY_DSN \
    SENTRY_AUTH_TOKEN
  do
    val="${!var_name:-}"
    if [ -n "$val" ]; then
      echo "${var_name}=${val}"
    fi
  done
} > "$out_file"

if [ -z "${NEXT_PUBLIC_GOOGLE_CLIENT_ID:-}" ]; then
  echo "::warning::NEXT_PUBLIC_GOOGLE_CLIENT_ID is unset; Google Drive OAuth uses the default client ID until you set your own Google Cloud OAuth Client ID."
fi

if [ -z "${NEXT_PUBLIC_MICROSOFT_CLIENT_ID:-}" ]; then
  echo "::warning::NEXT_PUBLIC_MICROSOFT_CLIENT_ID is unset; OneDrive OAuth uses the default client ID until you set your own Azure Entra App Client ID."
fi

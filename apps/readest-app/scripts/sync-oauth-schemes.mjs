#!/usr/bin/env node
// Synchronize Google OAuth reverse-DNS redirect schemes across Tauri, iOS, and
// Android manifests whenever NEXT_PUBLIC_GOOGLE_CLIENT_ID is overridden.
// Keeps the existing scheme intact when the variable is unset so fork builds
// work out of the box without editing native manifests manually.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOOGLE_CLIENT_ID_SUFFIX = '.apps.googleusercontent.com';
const SCHEME_PREFIX = 'com.googleusercontent.apps.';
const SCHEME_PATTERN = /com\.googleusercontent\.apps\.(?!gdrive-oauth\b)[A-Za-z0-9._-]+/g;

const readEnv = (key) => {
  if (process.env[key]?.trim()) return process.env[key].trim();
  for (const file of ['.env.local', '.env.tauri', '.env']) {
    const envPath = path.join(appDir, file);
    if (!existsSync(envPath)) continue;
    for (const line of readFileSync(envPath, 'utf8').split('\n')) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (match && match[1] === key) {
        const value = match[2].replace(/^["']|["']$/g, '').trim();
        if (value) return value;
      }
    }
  }
  return '';
};

const clientId = readEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID');
if (!clientId) {
  console.log('[sync-oauth-schemes] NEXT_PUBLIC_GOOGLE_CLIENT_ID not set; keeping manifest scheme as-is.');
  process.exit(0);
}

if (!clientId.endsWith(GOOGLE_CLIENT_ID_SUFFIX)) {
  console.error(
    `[sync-oauth-schemes] Invalid NEXT_PUBLIC_GOOGLE_CLIENT_ID "${clientId}": expected "*${GOOGLE_CLIENT_ID_SUFFIX}".`,
  );
  process.exit(1);
}

const targetScheme = `${SCHEME_PREFIX}${clientId.slice(0, -GOOGLE_CLIENT_ID_SUFFIX.length)}`;

const updateTextFile = (relativePath) => {
  const fullPath = path.join(appDir, relativePath);
  if (!existsSync(fullPath)) return false;
  const original = readFileSync(fullPath, 'utf8');
  const updated = original.replace(SCHEME_PATTERN, targetScheme);
  if (updated !== original) {
    writeFileSync(fullPath, updated, 'utf8');
    console.log(`[sync-oauth-schemes] Updated ${relativePath} -> ${targetScheme}`);
    return true;
  }
  return false;
};

updateTextFile('src-tauri/tauri.conf.json');
updateTextFile('src-tauri/Info-ios.plist');
updateTextFile('src-tauri/gen/android/app/src/main/AndroidManifest.xml');

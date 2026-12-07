export interface LuminaReadRuntimeConfig {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  apiBaseUrl?: string;
  objectStorageType?: string;
  storageFixedQuota?: number;
  translationFixedQuota?: number;
  fontBaseUrl?: string;
  selfHosted?: boolean;
}

declare global {
  interface Window {
    __LUMINAREAD_RUNTIME_CONFIG?: LuminaReadRuntimeConfig;
  }
}

// Where /runtime-config.js saves the config it sets, for the next page load.
export const RUNTIME_CONFIG_STORAGE_KEY = 'luminaread-runtime-config';
const LEGACY_RUNTIME_CONFIG_STORAGE_KEY = 'readest-runtime-config';
// Explicit user opt-in config for connecting any installed binary (including Tauri)
// to a private self-hosted LuminaRead backend.
export const PRIVATE_SERVER_STORAGE_KEY = 'luminaread-private-server-config';

const parseRuntimeConfigJson = (raw: string | null): LuminaReadRuntimeConfig | undefined => {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
    return parsed as LuminaReadRuntimeConfig;
  } catch {
    return undefined;
  }
};

export const getSavedPrivateServerConfig = (): LuminaReadRuntimeConfig | undefined => {
  if (typeof window === 'undefined') return undefined;
  try {
    return parseRuntimeConfigJson(localStorage.getItem(PRIVATE_SERVER_STORAGE_KEY));
  } catch {
    return undefined;
  }
};

export const savePrivateServerConfig = (config: LuminaReadRuntimeConfig | null): void => {
  if (typeof window === 'undefined') return;
  try {
    if (!config) {
      localStorage.removeItem(PRIVATE_SERVER_STORAGE_KEY);
      return;
    }
    localStorage.setItem(PRIVATE_SERVER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / private-browsing write failures
  }
};

// On a cached page load a web build's chunks can run before /runtime-config.js,
// and modules such as utils/supabase.ts read the config as they load. Until the
// script has run, use the config the last load saved, not the build's defaults
// (LuminaRead Cloud).
const getSavedRuntimeConfig = (): LuminaReadRuntimeConfig | undefined => {
  if (process.env['NEXT_PUBLIC_APP_PLATFORM'] !== 'web') return undefined;
  try {
    return parseRuntimeConfigJson(
      localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY) ??
        localStorage.getItem(LEGACY_RUNTIME_CONFIG_STORAGE_KEY),
    );
  } catch {
    return undefined;
  }
};

export const getRuntimeConfig = () =>
  typeof window === 'undefined'
    ? undefined
    : (getSavedPrivateServerConfig() ??
      window.__LUMINAREAD_RUNTIME_CONFIG ??
      getSavedRuntimeConfig());

export const getServerRuntimeConfig = (): LuminaReadRuntimeConfig => ({
  // Browser runtime config should prefer a public Supabase URL when provided.
  // SUPABASE_URL remains as a backward-compatible fallback for non-split setups.
  supabaseUrl:
    process.env['SUPABASE_PUBLIC_URL'] ??
    process.env['NEXT_PUBLIC_SUPABASE_URL'] ??
    process.env['SUPABASE_URL'],
  supabaseAnonKey: process.env['SUPABASE_ANON_KEY'] ?? process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'],
  apiBaseUrl:
    process.env['API_BASE_URL'] ??
    process.env['NEXT_PUBLIC_API_BASE_URL'] ??
    process.env['SITE_URL'],
  // These were previously baked as NEXT_PUBLIC_* build args; now read from runtime env so
  // the published image can be configured without rebuilding.
  objectStorageType:
    process.env['OBJECT_STORAGE_TYPE'] ?? process.env['NEXT_PUBLIC_OBJECT_STORAGE_TYPE'],
  // A self-hosted deployment unlocks every premium feature: there is no store
  // to buy from, and the operator already runs the infrastructure the paywall
  // funds.
  selfHosted:
    (process.env['SELF_HOSTED'] || process.env['NEXT_PUBLIC_SELF_HOSTED']) === 'true' || undefined,
  storageFixedQuota: (() => {
    const raw =
      process.env['STORAGE_FIXED_QUOTA'] ?? process.env['NEXT_PUBLIC_STORAGE_FIXED_QUOTA'];
    return raw ? parseInt(raw, 10) : undefined;
  })(),
  translationFixedQuota: (() => {
    const raw =
      process.env['TRANSLATION_FIXED_QUOTA'] ?? process.env['NEXT_PUBLIC_TRANSLATION_FIXED_QUOTA'];
    return raw ? parseInt(raw, 10) : undefined;
  })(),
  // Base URL of the directory holding the self-hosted CJK webfont bundles.
  // LuminaRead's public font CDN restricts CORS origins, so a
  // self-hosted deployment on a custom domain has to serve them itself (#5550).
  // `||` not `??`: compose passes the variable through even when it is unset,
  // and an empty string would build root-relative font URLs.
  fontBaseUrl:
    process.env['FONT_BASE_URL'] || process.env['NEXT_PUBLIC_FONT_BASE_URL'] || undefined,
});

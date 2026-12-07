import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { isTauriAppPlatform } from '@/services/environment';
import {
  getSavedPrivateServerConfig,
  savePrivateServerConfig,
  type LuminaReadRuntimeConfig,
} from '@/services/runtimeConfig';

export interface DiscoveredServerInfo {
  brand?: string;
  apiBaseUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  objectStorageType?: string;
  selfHosted?: boolean;
  inviteOnly?: boolean;
}

const REQUEST_TIMEOUT_MS = 8_000;

/**
 * Normalize a user-supplied server address into its origin (scheme + host + optional port).
 * Throws an Error with a clear message if invalid.
 */
export const normalizeServerUrl = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Server URL is required');
  }
  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const withScheme = hasExplicitScheme ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Invalid server URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Server URL must use http:// or https://');
  }
  return parsed.origin;
};

const clearStoredAuthSession = (): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  } catch {
    // Best-effort cleanup
  }
};

const resolveFetch = (): typeof fetch =>
  isTauriAppPlatform()
    ? (tauriFetch as unknown as typeof fetch)
    : globalThis.fetch.bind(globalThis);

/**
 * Discover and validate a private LuminaRead backend's public bootstrap config
 * from `<origin>/api/server-info`.
 */
export const probePrivateServer = async (
  rawUrl: string,
  fetchFn: typeof fetch = resolveFetch(),
): Promise<DiscoveredServerInfo> => {
  const origin = normalizeServerUrl(rawUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('Request timed out'), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetchFn(`${origin}/api/server-info`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Server responded with HTTP ${res.status}`);
    }
    const data = (await res.json()) as Partial<DiscoveredServerInfo>;
    const supabaseUrl = data.supabaseUrl?.trim() || '';
    const supabaseAnonKey = data.supabaseAnonKey?.trim() || '';
    const apiBaseUrl = data.apiBaseUrl?.trim() || origin;
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('Server is missing authentication configuration (supabaseUrl / anonKey)');
    }
    return {
      brand: data.brand,
      apiBaseUrl: normalizeServerUrl(apiBaseUrl),
      supabaseUrl: normalizeServerUrl(supabaseUrl),
      supabaseAnonKey,
      objectStorageType: data.objectStorageType,
      selfHosted: data.selfHosted ?? true,
      inviteOnly: data.inviteOnly ?? false,
    };
  } finally {
    clearTimeout(timer);
  }
};

export const connectPrivateServer = async (
  rawUrl: string,
  fetchFn?: typeof fetch,
): Promise<DiscoveredServerInfo> => {
  const info = await probePrivateServer(rawUrl, fetchFn);
  const config: LuminaReadRuntimeConfig = {
    apiBaseUrl: info.apiBaseUrl,
    supabaseUrl: info.supabaseUrl,
    supabaseAnonKey: info.supabaseAnonKey,
    objectStorageType: info.objectStorageType ?? 's3',
    selfHosted: true,
  };
  clearStoredAuthSession();
  savePrivateServerConfig(config);
  return info;
};

export const disconnectPrivateServer = (): void => {
  clearStoredAuthSession();
  savePrivateServerConfig(null);
};

export const getConnectedPrivateServerOrigin = (): string | null => {
  const cfg = getSavedPrivateServerConfig();
  if (!cfg?.apiBaseUrl && !cfg?.supabaseUrl) return null;
  try {
    return new URL((cfg.apiBaseUrl ?? cfg.supabaseUrl)!).origin;
  } catch {
    return null;
  }
};

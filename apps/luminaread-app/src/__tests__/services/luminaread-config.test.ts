// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('LuminaRead configuration helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('reports Supabase as unconfigured when env overrides clear defaults', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEFAULT_SUPABASE_URL_BASE64', '');
    vi.stubEnv('NEXT_PUBLIC_DEFAULT_SUPABASE_KEY_BASE64', '');
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    const { isSupabaseConfigured } = await import('@/utils/supabaseConfig');
    const { supabase } = await import('@/utils/supabase');
    expect(isSupabaseConfigured()).toBe(false);
    expect(supabase).toBeDefined();
  });

  it('reports PostHog telemetry as unconfigured when env overrides clear defaults', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEFAULT_POSTHOG_URL_BASE64', '');
    vi.stubEnv('NEXT_PUBLIC_DEFAULT_POSTHOG_KEY_BASE64', '');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', '');
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', '');
    const { isTelemetryConfigured } = await import('@/context/PHContext');
    expect(isTelemetryConfigured()).toBe(false);
  });

  it('filters cloud providers using NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLED_CLOUD_PROVIDERS', 'gdrive');
    const { isCloudProviderEnabledInBuild } = await import('@/services/sync/cloudSyncProvider');
    expect(isCloudProviderEnabledInBuild('gdrive')).toBe(true);
    expect(isCloudProviderEnabledInBuild('webdav')).toBe(false);
    expect(isCloudProviderEnabledInBuild('s3')).toBe(false);
    expect(isCloudProviderEnabledInBuild('onedrive')).toBe(false);
    expect(isCloudProviderEnabledInBuild('icloud')).toBe(false);
  });

  it('allows overriding SYNC_BASE_DIR via NEXT_PUBLIC_SYNC_FOLDER_NAME', async () => {
    vi.stubEnv('NEXT_PUBLIC_SYNC_FOLDER_NAME', 'LuminaRead');
    const { SYNC_BASE_DIR, buildBasePath } = await import('@/services/sync/file/layout');
    expect(SYNC_BASE_DIR).toBe('LuminaRead');
    expect(buildBasePath('/')).toBe('/LuminaRead');
  });
});

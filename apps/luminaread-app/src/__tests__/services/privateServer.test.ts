import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@tauri-apps/plugin-http', () => ({
  fetch: vi.fn(),
}));

import {
  connectPrivateServer,
  disconnectPrivateServer,
  getConnectedPrivateServerOrigin,
  normalizeServerUrl,
  probePrivateServer,
} from '@/services/privateServer';
import { getRuntimeConfig } from '@/services/runtimeConfig';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv('NEXT_PUBLIC_APP_PLATFORM', 'tauri');
});

describe('normalizeServerUrl', () => {
  test('normalizes bare hosts, strips trailing paths, and rejects bad schemes', () => {
    expect(normalizeServerUrl('books.example.com/api')).toBe('https://books.example.com');
    expect(normalizeServerUrl('http://100.64.0.5:3000/library')).toBe('http://100.64.0.5:3000');
    expect(() => normalizeServerUrl('')).toThrow(/required/i);
    expect(() => normalizeServerUrl('ftp://books.example.com')).toThrow(/http/i);
  });
});

describe('probePrivateServer / connectPrivateServer / disconnectPrivateServer', () => {
  test('discovers server-info, persists runtime config, and resets on disconnect', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          brand: 'LuminaRead',
          apiBaseUrl: 'https://books.example.com',
          supabaseUrl: 'https://books.example.com',
          supabaseAnonKey: 'anon-key-abc',
          objectStorageType: 's3',
          selfHosted: true,
          inviteOnly: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    localStorage.setItem('token', 'old-token');
    const info = await connectPrivateServer(
      'books.example.com',
      fetchMock as unknown as typeof fetch,
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://books.example.com/api/server-info',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(info.inviteOnly).toBe(true);
    expect(localStorage.getItem('token')).toBeNull();
    expect(getConnectedPrivateServerOrigin()).toBe('https://books.example.com');
    expect(getRuntimeConfig()).toMatchObject({
      apiBaseUrl: 'https://books.example.com',
      supabaseUrl: 'https://books.example.com',
      supabaseAnonKey: 'anon-key-abc',
      selfHosted: true,
    });

    disconnectPrivateServer();
    expect(getConnectedPrivateServerOrigin()).toBeNull();
    expect(getRuntimeConfig()).toBeUndefined();
  });

  test('rejects servers missing Supabase discovery fields', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ brand: 'LuminaRead' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(
      probePrivateServer('https://bad.example.com', fetchMock as unknown as typeof fetch),
    ).rejects.toThrow(/missing authentication/i);
  });
});

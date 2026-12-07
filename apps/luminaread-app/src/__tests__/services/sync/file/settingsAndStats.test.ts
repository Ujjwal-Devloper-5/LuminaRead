// @vitest-environment happy-dom
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { FileSyncProvider } from '@/services/sync/file/provider';
import {
  buildPortableSettingsSnapshot,
  mergeStatsCollections,
  syncSettingsFile,
  syncStatsFile,
} from '@/services/sync/file/settingsAndStats';
import { useSettingsStore } from '@/store/settingsStore';
import type { SystemSettings } from '@/types/settings';
import type { EnvConfigType } from '@/services/environment';

const createMemoryProvider = (
  rootPath = '/',
): FileSyncProvider & { files: Map<string, string> } => {
  const files = new Map<string, string>();
  return {
    rootPath,
    files,
    ensureDir: vi.fn(async () => {}),
    readText: vi.fn(async (p: string) => files.get(p) ?? null),
    writeText: vi.fn(async (p: string, text: string) => {
      files.set(p, text);
    }),
    readBinary: vi.fn(async () => null),
    writeBinary: vi.fn(async () => {}),
    head: vi.fn(async () => null),
    listDir: vi.fn(async () => []),
    deleteFile: vi.fn(async (p: string) => {
      files.delete(p);
    }),
    deleteDir: vi.fn(async () => {}),
  } as unknown as FileSyncProvider & { files: Map<string, string> };
};

const makeSettings = (overrides: Partial<SystemSettings> = {}): SystemSettings =>
  ({
    version: 5,
    migrationVersion: 3,
    localBooksDir: '/home/user/Books',
    libraryViewMode: 'grid',
    librarySortBy: 'title',
    libraryColumns: 4,
    googleDrive: { enabled: true, accountLabel: 'me@gmail.com' },
    s3: {
      enabled: false,
      endpoint: 'https://r2.example.com',
      region: 'auto',
      bucket: 'books',
      accessKeyId: 'SECRET_KEY_ID',
      secretAccessKey: 'TOP_SECRET',
    },
    globalViewSettings: {
      defaultFont: 'Literata',
    },
    ...overrides,
  }) as unknown as SystemSettings;

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('buildPortableSettingsSnapshot', () => {
  test('strips credentials and cloud connection slices while preserving reader preferences', () => {
    const snap = buildPortableSettingsSnapshot(makeSettings());
    expect(snap.googleDrive).toBeUndefined();
    expect(snap.s3).toBeUndefined();
    expect(snap.localBooksDir).toBeUndefined();
    expect(snap.libraryViewMode).toBe('grid');
    expect(snap.globalViewSettings?.defaultFont).toBe('Literata');
  });
});

describe('syncSettingsFile', () => {
  test('uploads initial local settings and pulls newer remote settings on another device', async () => {
    const provider = createMemoryProvider('/');
    const saveSettings = vi.fn(async () => {});
    const envConfig: EnvConfigType = {
      getAppService: async () => ({ saveSettings }) as never,
    };

    const initial = makeSettings({ libraryColumns: 5 });
    useSettingsStore.setState({ settings: initial });

    await syncSettingsFile(envConfig, provider, 'silent', 'dev-a');
    const raw = provider.files.get('/LuminaRead/settings.json');
    expect(raw).toBeDefined();
    const written = JSON.parse(raw!);
    expect(written.settings.libraryColumns).toBe(5);
    expect(written.settings.googleDrive).toBeUndefined();

    // Simulate another device pushing a newer setting update remotely
    localStorage.clear();
    useSettingsStore.setState({ settings: makeSettings({ libraryColumns: 3 }) });
    provider.files.set(
      '/LuminaRead/settings.json',
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: Date.now() + 50_000,
        deviceId: 'dev-b',
        settings: { libraryColumns: 7, libraryViewMode: 'list' },
      }),
    );

    await syncSettingsFile(envConfig, provider, 'silent', 'dev-a');
    expect(useSettingsStore.getState().settings.libraryColumns).toBe(7);
    expect(useSettingsStore.getState().settings.libraryViewMode).toBe('list');
    expect(useSettingsStore.getState().settings.googleDrive?.accountLabel).toBe('me@gmail.com');
    expect(saveSettings).toHaveBeenCalledTimes(1);
  });

  test('respects send-only strategy by not overwriting local settings from remote', async () => {
    const provider = createMemoryProvider('/');
    const saveSettings = vi.fn(async () => {});
    const envConfig: EnvConfigType = {
      getAppService: async () => ({ saveSettings }) as never,
    };
    provider.files.set(
      '/LuminaRead/settings.json',
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: Date.now() + 50_000,
        settings: { libraryColumns: 8 },
      }),
    );
    useSettingsStore.setState({ settings: makeSettings({ libraryColumns: 4 }) });

    await syncSettingsFile(envConfig, provider, 'send', 'dev-a');
    expect(useSettingsStore.getState().settings.libraryColumns).toBe(4);
    expect(saveSettings).not.toHaveBeenCalled();
  });
});

describe('mergeStatsCollections & syncStatsFile', () => {
  test('merges overlapping reading events keeping max duration and union speed samples', () => {
    const merged = mergeStatsCollections(
      [{ bookMd5: 'b1', title: 'Book One', authors: 'Author' }],
      [
        {
          bookMd5: 'b1',
          page: 10,
          startTime: 1000,
          duration: 12,
          totalPages: 200,
          speed: [
            { lang: 'en', unit: 'words', count: 50, durationMs: 12000, startTimeMs: 1000000 },
          ],
        },
      ],
      [
        { bookMd5: 'b1', title: 'Book One', authors: 'Author' },
        { bookMd5: 'b2', title: 'Book Two', authors: 'Author 2' },
      ],
      [
        {
          bookMd5: 'b1',
          page: 10,
          startTime: 1000,
          duration: 25,
          totalPages: 200,
          speed: [
            { lang: 'en', unit: 'words', count: 60, durationMs: 13000, startTimeMs: 1020000 },
          ],
        },
        { bookMd5: 'b2', page: 1, startTime: 2000, duration: 30, totalPages: 150 },
      ],
    );

    expect(merged.mergedBooks).toHaveLength(2);
    expect(merged.mergedEvents).toHaveLength(2);
    expect(merged.mergedEvents[0]!.duration).toBe(25);
    expect(merged.mergedEvents[0]!.speed).toHaveLength(2);
    expect(merged.remoteDeltaEvents).toHaveLength(2);
    expect(merged.needsRemoteWrite).toBe(true);
  });

  test('pulls remote stats into StatisticsDb and writes local additions back to stats.json', async () => {
    const provider = createMemoryProvider('/');
    provider.files.set(
      '/LuminaRead/stats.json',
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: 5000,
        books: [{ bookMd5: 'remote-book', title: 'Remote', authors: 'R' }],
        events: [
          { bookMd5: 'remote-book', page: 5, startTime: 3000, duration: 40, totalPages: 100 },
        ],
      }),
    );

    const applyRemoteEvents = vi.fn(async () => {});
    const mockDb = {
      getEventsForPush: vi.fn(async () => ({
        books: [{ bookMd5: 'local-book', title: 'Local', authors: 'L' }],
        events: [{ bookMd5: 'local-book', page: 2, startTime: 1500, duration: 15, totalPages: 50 }],
      })),
      applyRemoteEvents,
    };
    const envConfig: EnvConfigType = { getAppService: async () => ({}) as never };

    await syncStatsFile(envConfig, provider, 'silent', mockDb);

    expect(applyRemoteEvents).toHaveBeenCalledTimes(1);
    const written = JSON.parse(provider.files.get('/LuminaRead/stats.json')!);
    expect(written.books).toHaveLength(2);
    expect(written.events).toHaveLength(2);
  });
});

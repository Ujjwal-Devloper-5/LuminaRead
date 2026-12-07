import type { EnvConfigType } from '@/services/environment';
import { mergeRestoredSettings, sanitizeSettingsForBackup } from '@/services/backupService';
import { StatisticsDb } from '@/services/statistics/statisticsDb';
import { useSettingsStore } from '@/store/settingsStore';
import type { SystemSettings } from '@/types/settings';
import type { PageStatEvent, StatBook } from '@/types/statistics';
import type { SyncStrategy } from './engine';
import { ancestorsOf, buildSettingsPath, buildStatsPath } from './layout';
import type { FileSyncProvider } from './provider';

export interface RemoteSettingsSnapshot {
  schemaVersion: 1;
  updatedAt: number;
  deviceId?: string;
  settings: Partial<SystemSettings>;
}

export interface RemoteStatsSnapshot {
  schemaVersion: 1;
  updatedAt: number;
  books: StatBook[];
  events: PageStatEvent[];
}

const CLOUD_CONNECTION_KEYS = [
  'webdav',
  'googleDrive',
  's3',
  'onedrive',
  'icloud',
  'luminareadCloud',
  'readestCloud',
] as const;

const SETTINGS_META_STORAGE_KEY = 'luminaread_file_settings_sync_meta_v1';

interface LocalSettingsSyncMeta {
  hash: string;
  changedAt: number;
}

const readLocalSettingsMeta = (): LocalSettingsSyncMeta | null => {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SETTINGS_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSettingsSyncMeta>;
    if (typeof parsed.hash !== 'string' || typeof parsed.changedAt !== 'number') return null;
    return { hash: parsed.hash, changedAt: parsed.changedAt };
  } catch {
    return null;
  }
};

const writeLocalSettingsMeta = (meta: LocalSettingsSyncMeta): void => {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota / restricted mode errors
  }
};

/**
 * Strip device-local fields, credentials, and cloud provider connection slices
 * so syncing settings through Google Drive / WebDAV / S3 never leaks secrets or
 * clobbers another device's backend configuration.
 */
export const buildPortableSettingsSnapshot = (
  settings: SystemSettings,
): Partial<SystemSettings> => {
  const sanitized = sanitizeSettingsForBackup(settings, {
    includeCredentials: false,
  }) as unknown as Record<string, unknown>;
  for (const key of CLOUD_CONNECTION_KEYS) {
    delete sanitized[key];
  }
  return sanitized as Partial<SystemSettings>;
};

const parseRemoteSettings = (raw: string | null): RemoteSettingsSnapshot | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RemoteSettingsSnapshot>;
    if (
      parsed?.schemaVersion !== 1 ||
      typeof parsed.updatedAt !== 'number' ||
      !parsed.settings ||
      typeof parsed.settings !== 'object'
    ) {
      return null;
    }
    return parsed as RemoteSettingsSnapshot;
  } catch {
    return null;
  }
};

const hashJson = (value: unknown): string => JSON.stringify(value);

/**
 * Sync non-secret preferences (`<SYNC_BASE_DIR>/settings.json`) with a cloud
 * file provider so zero-backend users retain themes, highlights, dictionaries,
 * bookshelves, and reading layout across devices.
 */
export const syncSettingsFile = async (
  envConfig: EnvConfigType,
  provider: FileSyncProvider,
  strategy: SyncStrategy,
  deviceId?: string,
): Promise<void> => {
  if (typeof provider.readText !== 'function' || typeof provider.writeText !== 'function') return;

  const settingsPath = buildSettingsPath(provider.rootPath);
  const current = useSettingsStore.getState().settings;
  if (!current || Object.keys(current).length === 0) return;

  const localPortable = buildPortableSettingsSnapshot(current);
  const localHash = hashJson(localPortable);
  const prevMeta = readLocalSettingsMeta();
  const localChangedAt = !prevMeta
    ? 0
    : prevMeta.hash !== localHash
      ? Date.now()
      : prevMeta.changedAt;
  if (!prevMeta || prevMeta.hash !== localHash) {
    writeLocalSettingsMeta({ hash: localHash, changedAt: localChangedAt });
  }

  const remote = parseRemoteSettings(await provider.readText(settingsPath));
  if (remote) {
    const remotePortable = buildPortableSettingsSnapshot(remote.settings as SystemSettings);
    const remoteHash = hashJson(remotePortable);

    if (strategy !== 'send' && remote.updatedAt > localChangedAt && remoteHash !== localHash) {
      const merged = mergeRestoredSettings(useSettingsStore.getState().settings, remotePortable);
      useSettingsStore.getState().setSettings(merged);
      const appService = await envConfig.getAppService();
      await appService.saveSettings(merged);
      const mergedHash = hashJson(buildPortableSettingsSnapshot(merged));
      writeLocalSettingsMeta({ hash: mergedHash, changedAt: remote.updatedAt });
      return;
    }

    if (strategy !== 'receive' && localChangedAt > remote.updatedAt && remoteHash !== localHash) {
      const nextPayload: RemoteSettingsSnapshot = {
        schemaVersion: 1,
        updatedAt: localChangedAt,
        deviceId,
        settings: localPortable,
      };
      await provider.ensureDir(ancestorsOf(settingsPath));
      await provider.writeText(settingsPath, JSON.stringify(nextPayload));
      writeLocalSettingsMeta({ hash: localHash, changedAt: localChangedAt });
    }
    return;
  }

  if (strategy === 'receive') return;
  const now = localChangedAt > 0 ? localChangedAt : Date.now();
  const initialPayload: RemoteSettingsSnapshot = {
    schemaVersion: 1,
    updatedAt: now,
    deviceId,
    settings: localPortable,
  };
  await provider.ensureDir(ancestorsOf(settingsPath));
  await provider.writeText(settingsPath, JSON.stringify(initialPayload));
  writeLocalSettingsMeta({ hash: localHash, changedAt: now });
};

const eventKey = (e: PageStatEvent): string => `${e.bookMd5}::${e.page}::${e.startTime}`;

const mergePageEvent = (a: PageStatEvent, b: PageStatEvent): PageStatEvent => {
  const speedMap = new Map<number, NonNullable<PageStatEvent['speed']>[number]>();
  for (const s of [...(a.speed ?? []), ...(b.speed ?? [])]) {
    speedMap.set(s.startTimeMs, s);
  }
  const speed = speedMap.size > 0 ? [...speedMap.values()] : undefined;
  return {
    bookMd5: a.bookMd5,
    page: a.page,
    startTime: a.startTime,
    duration: Math.max(a.duration, b.duration),
    totalPages: Math.max(a.totalPages, b.totalPages),
    ...(speed ? { speed } : {}),
  };
};

export interface MergedStatsResult {
  mergedBooks: StatBook[];
  mergedEvents: PageStatEvent[];
  remoteDeltaBooks: StatBook[];
  remoteDeltaEvents: PageStatEvent[];
  needsRemoteWrite: boolean;
}

/** Merge local and remote reading statistics with monotonic duration & speed union. */
export const mergeStatsCollections = (
  localBooks: StatBook[],
  localEvents: PageStatEvent[],
  remoteBooks: StatBook[],
  remoteEvents: PageStatEvent[],
): MergedStatsResult => {
  const booksByMd5 = new Map<string, StatBook>();
  const localBookSet = new Set(localBooks.map((b) => b.bookMd5));
  for (const b of remoteBooks) booksByMd5.set(b.bookMd5, b);
  for (const b of localBooks) {
    const existing = booksByMd5.get(b.bookMd5);
    booksByMd5.set(
      b.bookMd5,
      existing
        ? {
            bookMd5: b.bookMd5,
            title: b.title || existing.title,
            authors: b.authors || existing.authors,
          }
        : b,
    );
  }

  const localMap = new Map(localEvents.map((e) => [eventKey(e), e]));
  const remoteMap = new Map(remoteEvents.map((e) => [eventKey(e), e]));
  const allKeys = new Set([...localMap.keys(), ...remoteMap.keys()]);

  const mergedEvents: PageStatEvent[] = [];
  const remoteDeltaEvents: PageStatEvent[] = [];
  let needsRemoteWrite = localBooks.some(
    (b) => !remoteBooks.some((rb) => rb.bookMd5 === b.bookMd5),
  );

  for (const key of allKeys) {
    const l = localMap.get(key);
    const r = remoteMap.get(key);
    if (l && r) {
      const m = mergePageEvent(l, r);
      mergedEvents.push(m);
      if (m.duration > l.duration || (m.speed?.length ?? 0) > (l.speed?.length ?? 0)) {
        remoteDeltaEvents.push(m);
      }
      if (m.duration > r.duration || (m.speed?.length ?? 0) > (r.speed?.length ?? 0)) {
        needsRemoteWrite = true;
      }
    } else if (r) {
      mergedEvents.push(r);
      remoteDeltaEvents.push(r);
    } else if (l) {
      mergedEvents.push(l);
      needsRemoteWrite = true;
    }
  }

  mergedEvents.sort((a, b) => a.startTime - b.startTime || a.page - b.page);
  const deltaBookHashes = new Set(remoteDeltaEvents.map((e) => e.bookMd5));
  const remoteDeltaBooks = remoteBooks.filter(
    (b) => deltaBookHashes.has(b.bookMd5) || !localBookSet.has(b.bookMd5),
  );

  return {
    mergedBooks: [...booksByMd5.values()],
    mergedEvents,
    remoteDeltaBooks,
    remoteDeltaEvents,
    needsRemoteWrite,
  };
};

const parseRemoteStats = (raw: string | null): RemoteStatsSnapshot | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RemoteStatsSnapshot>;
    if (
      parsed?.schemaVersion !== 1 ||
      !Array.isArray(parsed.books) ||
      !Array.isArray(parsed.events)
    ) {
      return null;
    }
    return parsed as RemoteStatsSnapshot;
  } catch {
    return null;
  }
};

/**
 * Sync reading statistics (`<SYNC_BASE_DIR>/stats.json`) with a cloud file
 * provider without requiring a Supabase account.
 */
export const syncStatsFile = async (
  envConfig: EnvConfigType,
  provider: FileSyncProvider,
  strategy: SyncStrategy,
  dbOverride?: Pick<StatisticsDb, 'getEventsForPush' | 'applyRemoteEvents'>,
): Promise<void> => {
  if (typeof provider.readText !== 'function' || typeof provider.writeText !== 'function') return;

  const statsDb =
    dbOverride ?? (await StatisticsDb.open(await envConfig.getAppService()).catch(() => null));
  if (!statsDb) return;

  const statsPath = buildStatsPath(provider.rootPath);
  const remote = parseRemoteStats(await provider.readText(statsPath));
  const { books: localBooks, events: localEvents } = await statsDb.getEventsForPush(-1);

  if (!remote && localBooks.length === 0 && localEvents.length === 0) return;

  const { mergedBooks, mergedEvents, remoteDeltaBooks, remoteDeltaEvents, needsRemoteWrite } =
    mergeStatsCollections(localBooks, localEvents, remote?.books ?? [], remote?.events ?? []);

  if (strategy !== 'send' && (remoteDeltaBooks.length > 0 || remoteDeltaEvents.length > 0)) {
    await statsDb.applyRemoteEvents(remoteDeltaBooks, remoteDeltaEvents);
  }

  if (strategy !== 'receive' && (needsRemoteWrite || !remote)) {
    const payload: RemoteStatsSnapshot = {
      schemaVersion: 1,
      updatedAt: Date.now(),
      books: mergedBooks,
      events: mergedEvents,
    };
    await provider.ensureDir(ancestorsOf(statsPath));
    await provider.writeText(statsPath, JSON.stringify(payload));
  }
};

// Per-device Send to LuminaRead preferences, stored in localStorage (not synced
// across devices).

const DRAIN_ENABLED_KEY = 'luminaread-send-drain-enabled';
const LEGACY_DRAIN_ENABLED_KEY = 'readest-send-drain-enabled';

/**
 * Whether this device should drain the Send to LuminaRead inbox — download,
 * convert, and import items emailed to the user's address. Defaults to true;
 * a user with several devices can turn it off on the ones that should not do
 * the work.
 */
export function isInboxDrainEnabled(): boolean {
  try {
    const val =
      localStorage.getItem(DRAIN_ENABLED_KEY) ?? localStorage.getItem(LEGACY_DRAIN_ENABLED_KEY);
    return val !== 'false';
  } catch {
    return true;
  }
}

export function setInboxDrainEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(DRAIN_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    /* localStorage unavailable — the default (enabled) stands */
  }
}

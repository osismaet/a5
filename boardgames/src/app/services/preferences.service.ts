import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Small wrapper around Capacitor Preferences (key/value storage that survives
 * app restarts; on the web it uses localStorage, on a phone it uses native storage).
 *
 * Values are stored as JSON strings. Reads and writes never throw: if storage is
 * blocked or the saved value is corrupt, get() returns null and the app just
 * falls back to its defaults.
 */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  async get<T>(key: string): Promise<T | null> {
    try {
      const { value } = await Preferences.get({ key });
      return value ? (JSON.parse(value) as T) : null;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown): Promise<void> {
    try {
      await Preferences.set({ key, value: JSON.stringify(value) });
    } catch {
      /* storage unavailable: nothing to do */
    }
  }

  async remove(key: string): Promise<void> {
    try {
      await Preferences.remove({ key });
    } catch {
      /* ignore */
    }
  }
}

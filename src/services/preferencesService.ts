import type { HistorySortOrder } from './predictionService';

export interface UserPreferences {
  savePredictionHistory: boolean;
  defaultHistorySort: HistorySortOrder;
  defaultExportFormat: 'csv' | 'json';
}

export const USER_PREFERENCES_STORAGE_KEY = 'neuroguard_user_preferences';
const PREFERENCES_UPDATED_EVENT = 'neuroguard:user-preferences-updated';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  savePredictionHistory: true,
  defaultHistorySort: 'newest',
  defaultExportFormat: 'csv',
};

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeUserPreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_USER_PREFERENCES };
  }
  const candidate = raw as Partial<UserPreferences>;
  return {
    savePredictionHistory:
      typeof candidate.savePredictionHistory === 'boolean'
        ? candidate.savePredictionHistory
        : DEFAULT_USER_PREFERENCES.savePredictionHistory,
    defaultHistorySort:
      candidate.defaultHistorySort === 'oldest' || candidate.defaultHistorySort === 'newest'
        ? candidate.defaultHistorySort
        : DEFAULT_USER_PREFERENCES.defaultHistorySort,
    defaultExportFormat:
      candidate.defaultExportFormat === 'json' || candidate.defaultExportFormat === 'csv'
        ? candidate.defaultExportFormat
        : DEFAULT_USER_PREFERENCES.defaultExportFormat,
  };
}

export function readUserPreferencesFromStorage(
  storage: Pick<Storage, 'getItem'> | null
): UserPreferences {
  if (!storage) return { ...DEFAULT_USER_PREFERENCES };
  try {
    const raw = storage.getItem(USER_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_PREFERENCES };
    return normalizeUserPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

export function writeUserPreferencesToStorage(
  preferences: UserPreferences,
  storage: Pick<Storage, 'setItem'> | null
): { saved: boolean; preferences: UserPreferences } {
  const normalized = normalizeUserPreferences(preferences);
  if (!storage) {
    return { saved: false, preferences: normalized };
  }
  try {
    storage.setItem(USER_PREFERENCES_STORAGE_KEY, JSON.stringify(normalized));
    return { saved: true, preferences: normalized };
  } catch {
    return { saved: false, preferences: normalized };
  }
}

export function getUserPreferences(): UserPreferences {
  return readUserPreferencesFromStorage(getSafeStorage());
}

export function saveUserPreferences(preferences: UserPreferences): {
  saved: boolean;
  preferences: UserPreferences;
} {
  const result = writeUserPreferencesToStorage(preferences, getSafeStorage());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<UserPreferences>(PREFERENCES_UPDATED_EVENT, {
        detail: result.preferences,
      })
    );
  }
  return result;
}

export function resetUserPreferences(): {
  saved: boolean;
  preferences: UserPreferences;
} {
  return saveUserPreferences({ ...DEFAULT_USER_PREFERENCES });
}

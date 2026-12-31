import { AppSettings, Category } from '../types/models';
import { DEFAULT_SETTINGS } from '../data/seedData';

export interface CloudSettingsFields {
  language?: 'id' | 'en';
  bolaOrenEnabled?: boolean;
  hideBalance?: boolean;
  monthlyBudgetTotal?: number;
  litePerformanceMode?: boolean;
}

export interface CloudCategoryOverride extends Category {
  categoryKey?: string;
}

/**
 * Pure conflict-resolution utility: merges local and remote lists using last-write-wins by updatedAt.
 */
export function mergeByIdTimestamp<T extends { id: string; updatedAt?: string }>(
  localItems: T[],
  remoteItems: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of localItems) {
    map.set(item.id, item);
  }
  for (const remote of remoteItems) {
    const existing = map.get(remote.id);
    if (!existing) {
      map.set(remote.id, remote);
      continue;
    }
    const localTime = existing.updatedAt ? Date.parse(existing.updatedAt) : 0;
    const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
    if (remoteTime >= localTime) {
      map.set(remote.id, remote);
    }
  }
  return Array.from(map.values());
}

/**
 * Merges default built-in categories with user-customized / custom cloud categories.
 * - Cloud entries matching a built-in categoryKey override the built-in entry (or hide it when hidden === true).
 * - New custom cloud entries are appended cleanly.
 */
export function mergeDynamicCategories(
  defaults: Category[],
  cloudCategories: CloudCategoryOverride[]
): Category[] {
  const overrideMap = new Map<string, CloudCategoryOverride>();
  const extras: Category[] = [];

  for (const c of cloudCategories) {
    const key = c.categoryKey || c.id;
    overrideMap.set(key, c);
  }

  const result: Category[] = [];
  const defaultIds = new Set(defaults.map((d) => d.id));

  for (const def of defaults) {
    const ov = overrideMap.get(def.id);
    if (ov) {
      if (!ov.hidden) {
        result.push({
          ...def,
          ...ov,
          id: def.id,
          keywords: Array.isArray(ov.keywords) ? ov.keywords : def.keywords,
        });
      }
    } else {
      result.push(def);
    }
  }

  for (const c of cloudCategories) {
    const key = c.categoryKey || c.id;
    if (!defaultIds.has(key) && !c.hidden) {
      extras.push({
        ...c,
        id: key,
        isCustom: true,
        keywords: Array.isArray(c.keywords) ? c.keywords : [],
      });
    }
  }

  return [...result, ...extras];
}

/**
 * Merges cloud-synced user preferences while strictly preserving device-local PIN & biometric settings.
 */
export function mergeCloudSettingsWithLocalPin(
  cloudDoc: CloudSettingsFields | null,
  localSettings: AppSettings
): AppSettings {
  if (!cloudDoc) return localSettings;
  return {
    ...DEFAULT_SETTINGS,
    ...localSettings,
    language: cloudDoc.language === 'en' ? 'en' : 'id',
    bolaOrenEnabled: Boolean(cloudDoc.bolaOrenEnabled),
    hideBalance: Boolean(cloudDoc.hideBalance),
    monthlyBudgetTotal: Number(cloudDoc.monthlyBudgetTotal) || DEFAULT_SETTINGS.monthlyBudgetTotal,
    litePerformanceMode: Boolean(cloudDoc.litePerformanceMode),
    pinEnabled: localSettings.pinEnabled,
    pinCode: localSettings.pinCode,
    biometricEnabled: localSettings.biometricEnabled,
  };
}

import { AppSettings } from '../types/models';
import { DEFAULT_SETTINGS } from '../data/seedData';

export interface CloudSettingsFields {
  language?: 'id' | 'en';
  bolaOrenEnabled?: boolean;
  hideBalance?: boolean;
  monthlyBudgetTotal?: number;
  litePerformanceMode?: boolean;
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

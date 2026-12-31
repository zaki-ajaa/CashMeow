import AsyncStorage from '@react-native-async-storage/async-storage';
import { CashMeowSnapshot } from '../types/models';

const STORAGE_KEY = '@cashmeow/snapshot_v1';

/**
 * Cloud-Sync Ready Repository Interface.
 * Currently backed by LocalAsyncStorageRepository; swap in a FirebaseFirestoreRepository
 * implementation later without changing any store or UI code.
 */
export interface CashMeowRepository {
  load(): Promise<CashMeowSnapshot | null>;
  save(snapshot: CashMeowSnapshot): Promise<void>;
  clear(): Promise<void>;
}

class LocalAsyncStorageRepository implements CashMeowRepository {
  async load(): Promise<CashMeowSnapshot | null> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as CashMeowSnapshot;
    } catch {
      return null;
    }
  }

  async save(snapshot: CashMeowSnapshot): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  async clear(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore clear errors gracefully
    }
  }
}

export const storageRepository: CashMeowRepository = new LocalAsyncStorageRepository();

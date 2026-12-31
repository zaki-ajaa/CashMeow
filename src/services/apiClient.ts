import { Platform } from 'react-native';
import { getAuthIdToken } from './authService';
import { firebaseProjectConfig } from './firebase';

export interface CloudSummaryResponse {
  version: string;
  month: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  netCashflow: number;
  savingsRatePct: number;
  monthlyBudgetTotal: number;
  budgetUsedPct: number;
  walletsCount: number;
  transactionsCount: number;
  goalsCount: number;
  unpaidBillsCount: number;
  syncedAt: string;
}

function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.origin;
  }
  const bridge = (firebaseProjectConfig as { authBridgeOrigin?: string }).authBridgeOrigin?.trim();
  return bridge ? bridge.replace(/\/+$/, '') : '';
}

export async function fetchBackendHealth(): Promise<{ status: string; version: string } | null> {
  const base = getApiBaseUrl();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/api/health`);
    if (!res.ok) return null;
    return (await res.json()) as { status: string; version: string };
  } catch {
    return null;
  }
}

export async function fetchCloudSummary(): Promise<CloudSummaryResponse | null> {
  const base = getApiBaseUrl();
  const token = await getAuthIdToken();
  if (!base || !token) return null;

  try {
    const res = await fetch(`${base}/api/v1/summary`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as { status?: string } & CloudSummaryResponse;
  } catch {
    return null;
  }
}

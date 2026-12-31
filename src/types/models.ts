export type Language = 'id' | 'en';

export type WalletType = 'bank' | 'ewallet' | 'cash';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type CatMood = 'sultan' | 'chill' | 'curious' | 'panic' | 'wink';

export type CatAvatarId =
  | 'oren'
  | 'calico'
  | 'tuxedo'
  | 'siamese'
  | 'scottish'
  | 'sakura'
  | 'matcha'
  | 'astro'
  | 'chef'
  | 'king'
  | 'ninja';

export type SyncStatus = 'preview' | 'syncing' | 'synced' | 'offline' | 'error';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  photoUrl?: string;
  avatarId?: CatAvatarId;
  customAvatarData?: string;
  authProvider?: 'google' | 'preview';
  createdAt: string;
  updatedAt?: string;
}

export type WalletAccent =
  | 'caramel'
  | 'sand'
  | 'sage'
  | 'sky'
  | 'lavender'
  | 'teal'
  | 'rose'
  | 'plum';

export interface Wallet {
  id: string;
  ownerId?: string;
  name: string;
  subtitle: string;
  type: WalletType;
  balance: number;
  accent: WalletAccent;
  isPrimary?: boolean;
  updatedAt?: string;
}

export type CategoryIconName =
  | 'utensils'
  | 'coffee'
  | 'bike'
  | 'home'
  | 'shopping-bag'
  | 'sparkles'
  | 'briefcase'
  | 'gift'
  | 'receipt'
  | 'heart'
  | 'car'
  | 'gamepad-2'
  | 'book-open'
  | 'dumbbell'
  | 'plane'
  | 'smartphone'
  | 'tag';

export interface Category {
  id: string;
  ownerId?: string;
  nameId: string;
  nameEn: string;
  type: 'expense' | 'income';
  icon: CategoryIconName;
  color: string;
  softBg: string;
  keywords: string[];
  isCustom?: boolean;
  hidden?: boolean;
  updatedAt?: string;
}

export interface Transaction {
  id: string;
  ownerId?: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  title: string;
  note?: string;
  date: string; // ISO string
  updatedAt?: string;
}

export interface Budget {
  id?: string;
  ownerId?: string;
  categoryId: string;
  limitAmount: number;
  updatedAt?: string;
}

export interface Goal {
  id: string;
  ownerId?: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  accent: 'caramel' | 'sage' | 'sand' | 'rose';
  emoji: string;
  updatedAt?: string;
}

export interface RecurringBill {
  id: string;
  ownerId?: string;
  title: string;
  amount: number;
  dueDay: number; // 1-31
  categoryId: string;
  walletId: string;
  lastPaidMonth?: string; // YYYY-MM
  updatedAt?: string;
}

export interface AppSettings {
  language: Language;
  bolaOrenEnabled: boolean;
  hideBalance: boolean;
  pinEnabled: boolean;
  pinCode: string; // 4 digits when enabled (kept device-local)
  biometricEnabled: boolean;
  monthlyBudgetTotal: number;
  litePerformanceMode: boolean;
}

export interface CashMeowSnapshot {
  user: UserProfile | null;
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  recurringBills: RecurringBill[];
  categories?: Category[];
  settings: AppSettings;
  updatedAt?: string;
}

export interface OrenFloatingNote {
  id: string;
  text: string;
  mood: CatMood;
}

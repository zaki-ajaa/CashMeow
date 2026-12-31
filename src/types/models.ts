export type Language = 'id' | 'en';

export type WalletType = 'bank' | 'ewallet' | 'cash';

export type TransactionType = 'expense' | 'income' | 'transfer';

export type CatMood = 'sultan' | 'chill' | 'curious' | 'panic' | 'wink';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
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
  name: string;
  subtitle: string;
  type: WalletType;
  balance: number;
  accent: WalletAccent;
  isPrimary?: boolean;
}

export interface Category {
  id: string;
  nameId: string;
  nameEn: string;
  type: 'expense' | 'income';
  icon:
    | 'utensils'
    | 'coffee'
    | 'bike'
    | 'home'
    | 'shopping-bag'
    | 'sparkles'
    | 'briefcase'
    | 'gift'
    | 'receipt';
  color: string;
  softBg: string;
  keywords: string[];
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  toWalletId?: string;
  title: string;
  note?: string;
  date: string; // ISO string
}

export interface Budget {
  categoryId: string;
  limitAmount: number;
}

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  accent: 'caramel' | 'sage' | 'sand' | 'rose';
  emoji: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  amount: number;
  dueDay: number; // 1-31
  categoryId: string;
  walletId: string;
  lastPaidMonth?: string; // YYYY-MM
}

export interface AppSettings {
  language: Language;
  bolaOrenEnabled: boolean;
  hideBalance: boolean;
  pinEnabled: boolean;
  pinCode: string; // 4 digits when enabled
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
  settings: AppSettings;
}

export interface OrenFloatingNote {
  id: string;
  text: string;
  mood: CatMood;
}

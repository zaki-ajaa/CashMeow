import { create } from 'zustand';
import {
  AppSettings,
  Budget,
  CashMeowSnapshot,
  CatMood,
  Goal,
  Language,
  OrenFloatingNote,
  RecurringBill,
  Transaction,
  TransactionType,
  UserProfile,
  Wallet,
  WalletType,
} from '../types/models';
import {
  createDemoSnapshot,
  createEmptySnapshot,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
} from '../data/seedData';
import { storageRepository } from '../services/storageRepository';
import { formatCompactIDR, getMonthKey } from '../utils/format';
import { getReactionQuote } from '../data/orenQuotes';

interface CashMeowState {
  hydrated: boolean;
  locked: boolean;
  user: UserProfile | null;
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  recurringBills: RecurringBill[];
  settings: AppSettings;
  categories: typeof DEFAULT_CATEGORIES;
  floatingNote: OrenFloatingNote | null;

  hydrate: () => Promise<void>;
  signInLocal: (name: string, email: string, useDemoData: boolean) => Promise<void>;
  signOutAndReset: () => Promise<void>;

  addWallet: (input: {
    name: string;
    subtitle: string;
    type: WalletType;
    balance: number;
    accent: Wallet['accent'];
  }) => void;

  addTransaction: (input: {
    type: TransactionType;
    amount: number;
    categoryId: string;
    walletId: string;
    toWalletId?: string;
    title: string;
    note?: string;
    date?: string;
  }) => void;
  deleteTransaction: (id: string) => void;

  transferBetweenWallets: (
    fromWalletId: string,
    toWalletId: string,
    amount: number,
    note?: string
  ) => { ok: boolean; error?: 'same' | 'insufficient' };

  updateBudgetLimit: (categoryId: string, limitAmount: number) => void;
  setMonthlyBudgetTotal: (amount: number) => void;

  addGoal: (input: { title: string; targetAmount: number; emoji: string; accent: Goal['accent'] }) => void;
  depositToGoal: (goalId: string, walletId: string, amount: number) => boolean;

  addBill: (input: {
    title: string;
    amount: number;
    dueDay: number;
    categoryId: string;
    walletId: string;
  }) => void;
  markBillPaid: (billId: string) => void;

  setLanguage: (lang: Language) => void;
  toggleBolaOren: () => void;
  toggleHideBalance: () => void;
  toggleLitePerformanceMode: () => void;
  enablePin: (pinCode: string) => void;
  disablePin: () => void;
  lockApp: () => void;
  unlockApp: (pinAttempt: string) => boolean;
  unlockByBiometric: () => void;

  triggerOrenNote: (text: string, mood: CatMood) => void;
  dismissOrenNote: () => void;
}

function extractSnapshot(state: CashMeowState): CashMeowSnapshot {
  return {
    user: state.user,
    wallets: state.wallets,
    transactions: state.transactions,
    budgets: state.budgets,
    goals: state.goals,
    recurringBills: state.recurringBills,
    settings: state.settings,
  };
}

function persist(get: () => CashMeowState) {
  void storageRepository.save(extractSnapshot(get()));
}

export const useCashMeowStore = create<CashMeowState>((set, get) => ({
  hydrated: false,
  locked: false,
  user: null,
  wallets: [],
  transactions: [],
  budgets: [],
  goals: [],
  recurringBills: [],
  settings: { ...DEFAULT_SETTINGS },
  categories: DEFAULT_CATEGORIES,
  floatingNote: null,

  hydrate: async () => {
    const saved = await storageRepository.load();
    if (saved && saved.user) {
      set({
        hydrated: true,
        locked: saved.settings.pinEnabled && saved.settings.pinCode.length === 4,
        user: saved.user,
        wallets: saved.wallets,
        transactions: saved.transactions,
        budgets: saved.budgets,
        goals: saved.goals,
        recurringBills: saved.recurringBills,
        settings: { ...DEFAULT_SETTINGS, ...saved.settings },
      });
    } else {
      // Load rich demo experience immediately by default so CashMeow feels alive on launch,
      // while still letting users switch/reset account anytime from Settings.
      const demo = createDemoSnapshot('Raka', 'raka@cashmeow.app');
      set({
        hydrated: true,
        locked: false,
        user: demo.user,
        wallets: demo.wallets,
        transactions: demo.transactions,
        budgets: demo.budgets,
        goals: demo.goals,
        recurringBills: demo.recurringBills,
        settings: demo.settings,
      });
      await storageRepository.save(demo);
    }
  },

  signInLocal: async (name, email, useDemoData) => {
    const cleanName = name.trim() || 'Raka';
    const cleanEmail = email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '')}@cashmeow.app`;
    const snap = useDemoData
      ? createDemoSnapshot(cleanName, cleanEmail)
      : createEmptySnapshot(cleanName, cleanEmail);
    const currentLang = get().settings.language;
    snap.settings.language = currentLang;

    set({
      user: snap.user,
      wallets: snap.wallets,
      transactions: snap.transactions,
      budgets: snap.budgets,
      goals: snap.goals,
      recurringBills: snap.recurringBills,
      settings: snap.settings,
      locked: false,
    });
    await storageRepository.save(snap);
  },

  signOutAndReset: async () => {
    await storageRepository.clear();
    set({
      user: null,
      wallets: [],
      transactions: [],
      budgets: [],
      goals: [],
      recurringBills: [],
      locked: false,
      floatingNote: null,
    });
  },

  addWallet: (input) => {
    const newWallet: Wallet = {
      id: `w-${Date.now()}`,
      name: input.name.trim(),
      subtitle: input.subtitle.trim() || (input.type === 'cash' ? 'Tunai' : input.type === 'ewallet' ? 'E-Wallet' : 'Bank'),
      type: input.type,
      balance: Math.max(0, Math.round(input.balance)),
      accent: input.accent,
    };
    set((s) => ({ wallets: [...s.wallets, newWallet] }));
    persist(get);
  },

  addTransaction: (input) => {
    const amount = Math.max(0, Math.round(input.amount));
    if (amount <= 0) return;

    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      type: input.type,
      amount,
      categoryId: input.categoryId,
      walletId: input.walletId,
      toWalletId: input.toWalletId,
      title: input.title.trim() || 'Transaksi',
      note: input.note?.trim(),
      date: input.date ?? new Date().toISOString(),
    };

    const lang = get().settings.language;
    const compact = formatCompactIDR(amount, lang);

    set((s) => {
      const wallets = s.wallets.map((w) => {
        if (input.type === 'expense' && w.id === input.walletId) {
          return { ...w, balance: Math.max(0, w.balance - amount) };
        }
        if (input.type === 'income' && w.id === input.walletId) {
          return { ...w, balance: w.balance + amount };
        }
        if (input.type === 'transfer') {
          if (w.id === input.walletId) return { ...w, balance: Math.max(0, w.balance - amount) };
          if (w.id === input.toWalletId) return { ...w, balance: w.balance + amount };
        }
        return w;
      });

      const reactionEvent =
        input.type === 'income'
          ? 'income'
          : input.type === 'transfer'
          ? 'transfer'
          : amount >= 250_000
          ? 'expense_big'
          : 'expense_small';
      const reaction = getReactionQuote(reactionEvent, lang, compact);

      return {
        wallets,
        transactions: [tx, ...s.transactions],
        floatingNote: {
          id: `note-${Date.now()}`,
          text: reaction.text,
          mood: reaction.mood,
        },
      };
    });

    persist(get);
  },

  deleteTransaction: (id) => {
    const existing = get().transactions.find((t) => t.id === id);
    if (!existing) return;

    set((s) => {
      const wallets = s.wallets.map((w) => {
        if (existing.type === 'expense' && w.id === existing.walletId) {
          return { ...w, balance: w.balance + existing.amount };
        }
        if (existing.type === 'income' && w.id === existing.walletId) {
          return { ...w, balance: Math.max(0, w.balance - existing.amount) };
        }
        if (existing.type === 'transfer') {
          if (w.id === existing.walletId) return { ...w, balance: w.balance + existing.amount };
          if (w.id === existing.toWalletId) return { ...w, balance: Math.max(0, w.balance - existing.amount) };
        }
        return w;
      });

      return {
        wallets,
        transactions: s.transactions.filter((t) => t.id !== id),
      };
    });
    persist(get);
  },

  transferBetweenWallets: (fromWalletId, toWalletId, amount, note) => {
    if (fromWalletId === toWalletId) return { ok: false, error: 'same' };
    const fromW = get().wallets.find((w) => w.id === fromWalletId);
    const toW = get().wallets.find((w) => w.id === toWalletId);
    if (!fromW || !toW || fromW.balance < amount) {
      return { ok: false, error: 'insufficient' };
    }
    const lang = get().settings.language;
    get().addTransaction({
      type: 'transfer',
      amount,
      categoryId: 'transfer',
      walletId: fromWalletId,
      toWalletId,
      title: `${fromW.name} → ${toW.name}`,
      note: note || (lang === 'id' ? 'Transfer antar dompet' : 'Wallet transfer'),
    });
    return { ok: true };
  },

  updateBudgetLimit: (categoryId, limitAmount) => {
    set((s) => {
      const exists = s.budgets.some((b) => b.categoryId === categoryId);
      const budgets = exists
        ? s.budgets.map((b) => (b.categoryId === categoryId ? { ...b, limitAmount } : b))
        : [...s.budgets, { categoryId, limitAmount }];
      return { budgets };
    });
    persist(get);
  },

  setMonthlyBudgetTotal: (amount) => {
    set((s) => ({
      settings: { ...s.settings, monthlyBudgetTotal: Math.max(100_000, Math.round(amount)) },
    }));
    persist(get);
  },

  addGoal: (input) => {
    const newGoal: Goal = {
      id: `g-${Date.now()}`,
      title: input.title.trim(),
      targetAmount: Math.max(10_000, Math.round(input.targetAmount)),
      currentAmount: 0,
      accent: input.accent,
      emoji: input.emoji || '🎯',
    };
    set((s) => ({ goals: [...s.goals, newGoal] }));
    persist(get);
  },

  depositToGoal: (goalId, walletId, amount) => {
    const clean = Math.max(0, Math.round(amount));
    const wallet = get().wallets.find((w) => w.id === walletId);
    const goal = get().goals.find((g) => g.id === goalId);
    if (!wallet || !goal || clean <= 0 || wallet.balance < clean) return false;

    const lang = get().settings.language;
    const reaction = getReactionQuote('goal', lang);

    set((s) => ({
      wallets: s.wallets.map((w) =>
        w.id === walletId ? { ...w, balance: Math.max(0, w.balance - clean) } : w
      ),
      goals: s.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + clean } : g
      ),
      floatingNote: {
        id: `note-${Date.now()}`,
        text: reaction.text,
        mood: reaction.mood,
      },
    }));
    persist(get);
    return true;
  },

  addBill: (input) => {
    const bill: RecurringBill = {
      id: `b-${Date.now()}`,
      title: input.title.trim(),
      amount: Math.max(1_000, Math.round(input.amount)),
      dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay))),
      categoryId: input.categoryId,
      walletId: input.walletId,
    };
    set((s) => ({ recurringBills: [...s.recurringBills, bill] }));
    persist(get);
  },

  markBillPaid: (billId) => {
    const bill = get().recurringBills.find((b) => b.id === billId);
    if (!bill) return;
    const currentMonth = getMonthKey();
    if (bill.lastPaidMonth === currentMonth) return;

    const lang = get().settings.language;
    const reaction = getReactionQuote('bill', lang);

    const tx: Transaction = {
      id: `tx-bill-${Date.now()}`,
      type: 'expense',
      amount: bill.amount,
      categoryId: bill.categoryId,
      walletId: bill.walletId,
      title: bill.title,
      note: lang === 'id' ? 'Tagihan rutin lunas' : 'Recurring bill paid',
      date: new Date().toISOString(),
    };

    set((s) => ({
      recurringBills: s.recurringBills.map((b) =>
        b.id === billId ? { ...b, lastPaidMonth: currentMonth } : b
      ),
      wallets: s.wallets.map((w) =>
        w.id === bill.walletId ? { ...w, balance: Math.max(0, w.balance - bill.amount) } : w
      ),
      transactions: [tx, ...s.transactions],
      floatingNote: {
        id: `note-${Date.now()}`,
        text: reaction.text,
        mood: reaction.mood,
      },
    }));
    persist(get);
  },

  setLanguage: (language) => {
    set((s) => ({ settings: { ...s.settings, language } }));
    persist(get);
  },

  toggleBolaOren: () => {
    set((s) => ({
      settings: { ...s.settings, bolaOrenEnabled: !s.settings.bolaOrenEnabled },
    }));
    persist(get);
  },

  toggleHideBalance: () => {
    set((s) => ({
      settings: { ...s.settings, hideBalance: !s.settings.hideBalance },
    }));
    persist(get);
  },

  toggleLitePerformanceMode: () => {
    set((s) => ({
      settings: { ...s.settings, litePerformanceMode: !s.settings.litePerformanceMode },
    }));
    persist(get);
  },

  enablePin: (pinCode) => {
    if (pinCode.length !== 4) return;
    set((s) => ({
      settings: { ...s.settings, pinEnabled: true, pinCode },
    }));
    persist(get);
  },

  disablePin: () => {
    set((s) => ({
      locked: false,
      settings: { ...s.settings, pinEnabled: false, pinCode: '' },
    }));
    persist(get);
  },

  lockApp: () => {
    if (get().settings.pinEnabled && get().settings.pinCode.length === 4) {
      set({ locked: true });
    }
  },

  unlockApp: (pinAttempt) => {
    if (pinAttempt === get().settings.pinCode) {
      set({ locked: false });
      return true;
    }
    return false;
  },

  unlockByBiometric: () => {
    set({ locked: false });
  },

  triggerOrenNote: (text, mood) => {
    set({
      floatingNote: {
        id: `note-${Date.now()}`,
        text,
        mood,
      },
    });
  },

  dismissOrenNote: () => {
    set({ floatingNote: null });
  },
}));

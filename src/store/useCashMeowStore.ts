import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppSettings,
  Budget,
  CashMeowSnapshot,
  CatMood,
  Goal,
  Language,
  OrenFloatingNote,
  RecurringBill,
  SyncStatus,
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
import { formatCompactIDR, getMonthKey } from '../utils/format';
import { getReactionQuote } from '../data/orenQuotes';
import { translate } from '../i18n/translations';
import { auth, normalizeLocalhostOrigin } from '../services/firebase';
import {
  signInWithGoogle,
  signOutGoogle,
  subscribeAuthState,
} from '../services/authService';
import {
  bootstrapUserSnapshot,
  checkUserAccountExists,
  deleteCloudTransactionWithWallets,
  mergeCloudSettingsWithLocalPin,
  saveCloudBill,
  saveCloudBudget,
  saveCloudGoal,
  saveCloudTransactionWithWallets,
  saveCloudUserSettings,
  saveCloudWallet,
  subscribeUserCollections,
} from '../services/firestoreRepository';
import { fetchCloudSummary } from '../services/apiClient';

const LOCAL_PIN_PREFS_KEY = '@cashmeow/device_pin_prefs_v1';

interface DeviceLocalPrefs {
  language: Language;
  pinEnabled: boolean;
  pinCode: string;
  biometricEnabled: boolean;
}

async function loadDeviceLocalPrefs(): Promise<Partial<DeviceLocalPrefs>> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_PIN_PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<DeviceLocalPrefs>;
  } catch {
    return {};
  }
}

async function saveDeviceLocalPrefs(settings: AppSettings): Promise<void> {
  try {
    const payload: DeviceLocalPrefs = {
      language: settings.language,
      pinEnabled: settings.pinEnabled,
      pinCode: settings.pinCode,
      biometricEnabled: settings.biometricEnabled,
    };
    await AsyncStorage.setItem(LOCAL_PIN_PREFS_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota error
  }
}

let authUnsubscribe: (() => void) | null = null;
let firestoreUnsubscribe: (() => void) | null = null;

interface CashMeowState {
  hydrated: boolean;
  locked: boolean;
  isAuthenticated: boolean;
  authBusy: boolean;
  authModalOpen: boolean;
  authError: string | null;
  standaloneBrowserUrl: string | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;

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
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogleAccount: () => Promise<boolean>;
  signOutAccount: () => Promise<void>;
  loadSampleDataToCloud: () => Promise<void>;
  syncWithBackendSummary: () => Promise<void>;

  addWallet: (input: {
    name: string;
    subtitle: string;
    type: WalletType;
    balance: number;
    accent: Wallet['accent'];
  }) => Promise<boolean>;

  addTransaction: (input: {
    type: TransactionType;
    amount: number;
    categoryId: string;
    walletId: string;
    toWalletId?: string;
    title: string;
    note?: string;
    date?: string;
  }) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<void>;

  transferBetweenWallets: (
    fromWalletId: string,
    toWalletId: string,
    amount: number,
    note?: string
  ) => { ok: boolean; error?: 'same' | 'insufficient' };

  updateBudgetLimit: (categoryId: string, limitAmount: number) => void;
  setMonthlyBudgetTotal: (amount: number) => void;

  addGoal: (input: {
    title: string;
    targetAmount: number;
    emoji: string;
    accent: Goal['accent'];
  }) => void;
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

async function ensureSignedInUid(
  get: () => CashMeowState
): Promise<string | null> {
  if (auth.currentUser) {
    return auth.currentUser.uid;
  }
  const ok = await get().signInWithGoogleAccount();
  const current = auth.currentUser as { uid: string } | null;
  if (!ok || !current) {
    return null;
  }
  return current.uid;
}

function makePreviewState(localPrefs: Partial<DeviceLocalPrefs>): Partial<CashMeowState> {
  const demo = createDemoSnapshot('Raka', 'preview@cashmeow.app');
  const mergedSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...demo.settings,
    language: localPrefs.language ?? DEFAULT_SETTINGS.language,
    pinEnabled: Boolean(localPrefs.pinEnabled),
    pinCode: localPrefs.pinCode ?? '',
    biometricEnabled: Boolean(localPrefs.biometricEnabled),
  };

  return {
    hydrated: true,
    isAuthenticated: false,
    syncStatus: 'preview',
    lastSyncedAt: null,
    locked: mergedSettings.pinEnabled && mergedSettings.pinCode.length === 4,
    user: {
      id: 'preview',
      name: 'Raka',
      email: '',
      authProvider: 'preview',
      createdAt: new Date().toISOString(),
    },
    wallets: demo.wallets,
    transactions: demo.transactions,
    budgets: demo.budgets,
    goals: demo.goals,
    recurringBills: demo.recurringBills,
    settings: mergedSettings,
  };
}

export const useCashMeowStore = create<CashMeowState>((set, get) => ({
  hydrated: false,
  locked: false,
  isAuthenticated: false,
  authBusy: false,
  authModalOpen: false,
  authError: null,
  standaloneBrowserUrl: null,
  syncStatus: 'preview',
  lastSyncedAt: null,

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
    normalizeLocalhostOrigin();
    const localPrefs = await loadDeviceLocalPrefs();

    if (!get().hydrated) {
      set(makePreviewState(localPrefs));
    }

    if (authUnsubscribe) {
      authUnsubscribe();
      authUnsubscribe = null;
    }

    authUnsubscribe = subscribeAuthState(async (fbUser) => {
      if (firestoreUnsubscribe) {
        firestoreUnsubscribe();
        firestoreUnsubscribe = null;
      }

      if (!fbUser) {
        const latestPrefs = await loadDeviceLocalPrefs();
        set({
          ...makePreviewState(latestPrefs),
          authBusy: false,
        });
        return;
      }

      const displayName =
        fbUser.displayName?.trim() ||
        fbUser.email?.split('@')[0] ||
        'CashMeow User';
      const userProfile: UserProfile = {
        id: fbUser.uid,
        name: displayName,
        email: fbUser.email ?? '',
        photoUrl: fbUser.photoURL ?? undefined,
        authProvider: 'google',
        createdAt: fbUser.metadata?.creationTime || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      set({
        isAuthenticated: true,
        authBusy: false,
        authModalOpen: false,
        authError: null,
        standaloneBrowserUrl: null,
        syncStatus: 'syncing',
        user: userProfile,
      });

      try {
        const exists = await checkUserAccountExists(fbUser.uid);
        if (!exists) {
          const starter = createEmptySnapshot(userProfile.name, userProfile.email);
          starter.settings.language = get().settings.language;
          await bootstrapUserSnapshot(fbUser.uid, userProfile, starter);
        }

        firestoreUnsubscribe = subscribeUserCollections(
          fbUser.uid,
          (bundle) => {
            const currentSettings = get().settings;
            const mergedSettings = mergeCloudSettingsWithLocalPin(
              bundle.userDoc,
              currentSettings
            );

            set({
              hydrated: true,
              isAuthenticated: true,
              syncStatus: 'synced',
              lastSyncedAt: new Date().toISOString(),
              user: {
                ...userProfile,
                name: bundle.userDoc?.name || userProfile.name,
                email: bundle.userDoc?.email || userProfile.email,
                photoUrl: bundle.userDoc?.photoUrl || userProfile.photoUrl,
                createdAt: bundle.userDoc?.createdAt || userProfile.createdAt,
              },
              wallets: bundle.wallets,
              transactions: bundle.transactions,
              budgets: bundle.budgets,
              goals: bundle.goals,
              recurringBills: bundle.recurringBills,
              settings: mergedSettings,
            });
          },
          (err) => {
            console.error('Realtime sync error:', err.message);
            set({ syncStatus: 'error' });
          }
        );
      } catch (err) {
        console.error('Account initialization error:', err);
        set({ syncStatus: 'error' });
      }
    });
  },

  openAuthModal: () => set({ authModalOpen: true, authError: null }),
  closeAuthModal: () => set({ authModalOpen: false, authError: null }),

  signInWithGoogleAccount: async () => {
    set({ authBusy: true, authError: null, standaloneBrowserUrl: null });
    const res = await signInWithGoogle();
    if (res.user) {
      set({ authBusy: false, authModalOpen: false, authError: null });
      return true;
    }

    if (res.needsStandaloneBrowser && res.standaloneUrl) {
      set({
        authBusy: false,
        authModalOpen: true,
        standaloneBrowserUrl: res.standaloneUrl,
        authError: translate(get().settings.language, 'authOpenBrowserNote'),
      });
      return false;
    }

    if (res.cancelled) {
      set({ authBusy: false });
      return false;
    }

    set({
      authBusy: false,
      authModalOpen: true,
      authError:
        res.errorMessage ||
        translate(get().settings.language, 'signInPromptNote'),
    });
    return false;
  },

  signOutAccount: async () => {
    if (firestoreUnsubscribe) {
      firestoreUnsubscribe();
      firestoreUnsubscribe = null;
    }
    try {
      await signOutGoogle();
    } catch {
      // ignore sign-out error
    }
    const localPrefs = await loadDeviceLocalPrefs();
    set({
      ...makePreviewState(localPrefs),
      authModalOpen: true,
      floatingNote: null,
    });
  },

  loadSampleDataToCloud: async () => {
    const uid = await ensureSignedInUid(get);
    if (!uid) return;
    const currentUser = get().user;
    if (!currentUser) return;
    set({ syncStatus: 'syncing' });
    const demo = createDemoSnapshot(currentUser.name, currentUser.email);
    demo.settings = { ...get().settings };
    try {
      await bootstrapUserSnapshot(uid, currentUser, demo);
      set({
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
        floatingNote: {
          id: `note-${Date.now()}`,
          text:
            get().settings.language === 'id'
              ? 'Data contoh sudah masuk ke akun Google kamu, siap dicoba!'
              : 'Sample financial data has been synced to your Google account!',
          mood: 'sultan',
        },
      });
    } catch {
      set({ syncStatus: 'error' });
    }
  },

  syncWithBackendSummary: async () => {
    if (!auth.currentUser) return;
    set({ syncStatus: 'syncing' });
    const summary = await fetchCloudSummary();
    if (summary) {
      set({ syncStatus: 'synced', lastSyncedAt: summary.syncedAt });
    } else {
      set({ syncStatus: auth.currentUser ? 'synced' : 'preview' });
    }
  },

  addWallet: async (input) => {
    const uid = await ensureSignedInUid(get);
    if (!uid) return false;

    const newWallet: Wallet = {
      id: `${uid}_w-${Date.now()}`,
      ownerId: uid,
      name: input.name.trim(),
      subtitle:
        input.subtitle.trim() ||
        (input.type === 'cash' ? 'Tunai' : input.type === 'ewallet' ? 'E-Wallet' : 'Bank'),
      type: input.type,
      balance: Math.max(0, Math.round(input.balance)),
      accent: input.accent,
      isPrimary: get().wallets.length === 0,
      updatedAt: new Date().toISOString(),
    };

    set((s) => ({ wallets: [...s.wallets, newWallet], syncStatus: 'syncing' }));
    try {
      await saveCloudWallet(uid, newWallet);
      set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      return true;
    } catch {
      set({ syncStatus: 'error' });
      return false;
    }
  },

  addTransaction: async (input) => {
    const amount = Math.max(0, Math.round(input.amount));
    if (amount <= 0) return false;

    const uid = await ensureSignedInUid(get);
    if (!uid) return false;

    // Ensure walletId exists in the signed-in user's live wallets
    const currentWallets = get().wallets;
    const targetWallet =
      currentWallets.find((w) => w.id === input.walletId) || currentWallets[0];
    if (!targetWallet) return false;

    const destWallet = input.toWalletId
      ? currentWallets.find((w) => w.id === input.toWalletId)
      : undefined;

    const now = new Date().toISOString();
    const tx: Transaction = {
      id: `${uid}_tx-${Date.now()}`,
      ownerId: uid,
      type: input.type,
      amount,
      categoryId: input.categoryId,
      walletId: targetWallet.id,
      toWalletId: destWallet?.id,
      title: input.title.trim() || 'Transaksi',
      note: input.note?.trim() || undefined,
      date: input.date ?? now,
      updatedAt: now,
    };

    const lang = get().settings.language;
    const compact = formatCompactIDR(amount, lang);
    const affectedWallets: Wallet[] = [];

    const nextWallets = currentWallets.map((w) => {
      if (input.type === 'expense' && w.id === targetWallet.id) {
        const updated = { ...w, balance: Math.max(0, w.balance - amount), updatedAt: now };
        affectedWallets.push(updated);
        return updated;
      }
      if (input.type === 'income' && w.id === targetWallet.id) {
        const updated = { ...w, balance: w.balance + amount, updatedAt: now };
        affectedWallets.push(updated);
        return updated;
      }
      if (input.type === 'transfer') {
        if (w.id === targetWallet.id) {
          const updated = { ...w, balance: Math.max(0, w.balance - amount), updatedAt: now };
          affectedWallets.push(updated);
          return updated;
        }
        if (destWallet && w.id === destWallet.id) {
          const updated = { ...w, balance: w.balance + amount, updatedAt: now };
          affectedWallets.push(updated);
          return updated;
        }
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

    set((s) => ({
      wallets: nextWallets,
      transactions: [tx, ...s.transactions],
      syncStatus: 'syncing',
      floatingNote: {
        id: `note-${Date.now()}`,
        text: reaction.text,
        mood: reaction.mood,
      },
    }));

    try {
      await saveCloudTransactionWithWallets(uid, tx, affectedWallets);
      set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      return true;
    } catch {
      set({ syncStatus: 'error' });
      return false;
    }
  },

  deleteTransaction: async (id) => {
    const uid = await ensureSignedInUid(get);
    if (!uid) return;
    const existing = get().transactions.find((t) => t.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const affectedWallets: Wallet[] = [];

    const nextWallets = get().wallets.map((w) => {
      if (existing.type === 'expense' && w.id === existing.walletId) {
        const updated = { ...w, balance: w.balance + existing.amount, updatedAt: now };
        affectedWallets.push(updated);
        return updated;
      }
      if (existing.type === 'income' && w.id === existing.walletId) {
        const updated = { ...w, balance: Math.max(0, w.balance - existing.amount), updatedAt: now };
        affectedWallets.push(updated);
        return updated;
      }
      if (existing.type === 'transfer') {
        if (w.id === existing.walletId) {
          const updated = { ...w, balance: w.balance + existing.amount, updatedAt: now };
          affectedWallets.push(updated);
          return updated;
        }
        if (w.id === existing.toWalletId) {
          const updated = { ...w, balance: Math.max(0, w.balance - existing.amount), updatedAt: now };
          affectedWallets.push(updated);
          return updated;
        }
      }
      return w;
    });

    set((s) => ({
      wallets: nextWallets,
      transactions: s.transactions.filter((t) => t.id !== id),
      syncStatus: 'syncing',
    }));

    try {
      await deleteCloudTransactionWithWallets(uid, id, affectedWallets);
      set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
    } catch {
      set({ syncStatus: 'error' });
    }
  },

  transferBetweenWallets: (fromWalletId, toWalletId, amount, note) => {
    if (fromWalletId === toWalletId) return { ok: false, error: 'same' };
    const fromW = get().wallets.find((w) => w.id === fromWalletId);
    const toW = get().wallets.find((w) => w.id === toWalletId);
    if (!fromW || !toW || fromW.balance < amount) {
      return { ok: false, error: 'insufficient' };
    }
    const lang = get().settings.language;
    void get().addTransaction({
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
    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;
      const budget: Budget = {
        id: `${uid}_${categoryId}`,
        ownerId: uid,
        categoryId,
        limitAmount: Math.max(0, Math.round(limitAmount)),
        updatedAt: new Date().toISOString(),
      };
      set((s) => {
        const exists = s.budgets.some((b) => b.categoryId === categoryId);
        const budgets = exists
          ? s.budgets.map((b) => (b.categoryId === categoryId ? budget : b))
          : [...s.budgets, budget];
        return { budgets, syncStatus: 'syncing' };
      });
      try {
        await saveCloudBudget(uid, budget);
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch {
        set({ syncStatus: 'error' });
      }
    })();
  },

  setMonthlyBudgetTotal: (amount) => {
    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;
      const nextSettings: AppSettings = {
        ...get().settings,
        monthlyBudgetTotal: Math.max(100_000, Math.round(amount)),
      };
      set({ settings: nextSettings, syncStatus: 'syncing' });
      const user = get().user;
      if (user) {
        try {
          await saveCloudUserSettings(uid, user, nextSettings);
          set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
        } catch {
          set({ syncStatus: 'error' });
        }
      }
    })();
  },

  addGoal: (input) => {
    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;
      const newGoal: Goal = {
        id: `${uid}_g-${Date.now()}`,
        ownerId: uid,
        title: input.title.trim(),
        targetAmount: Math.max(10_000, Math.round(input.targetAmount)),
        currentAmount: 0,
        accent: input.accent,
        emoji: input.emoji || '🎯',
        updatedAt: new Date().toISOString(),
      };
      set((s) => ({ goals: [...s.goals, newGoal], syncStatus: 'syncing' }));
      try {
        await saveCloudGoal(uid, newGoal);
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch {
        set({ syncStatus: 'error' });
      }
    })();
  },

  depositToGoal: (goalId, walletId, amount) => {
    const clean = Math.max(0, Math.round(amount));
    const wallet = get().wallets.find((w) => w.id === walletId);
    const goal = get().goals.find((g) => g.id === goalId);
    if (!wallet || !goal || clean <= 0 || wallet.balance < clean) return false;

    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;

      const latestWallet = get().wallets.find((w) => w.id === walletId) || get().wallets[0];
      const latestGoal = get().goals.find((g) => g.id === goalId);
      if (!latestWallet || !latestGoal || latestWallet.balance < clean) return;

      const now = new Date().toISOString();
      const updatedWallet: Wallet = {
        ...latestWallet,
        balance: Math.max(0, latestWallet.balance - clean),
        updatedAt: now,
      };
      const updatedGoal: Goal = {
        ...latestGoal,
        currentAmount: latestGoal.currentAmount + clean,
        updatedAt: now,
      };

      const lang = get().settings.language;
      const reaction = getReactionQuote('goal', lang);

      set((s) => ({
        wallets: s.wallets.map((w) => (w.id === updatedWallet.id ? updatedWallet : w)),
        goals: s.goals.map((g) => (g.id === updatedGoal.id ? updatedGoal : g)),
        syncStatus: 'syncing',
        floatingNote: {
          id: `note-${Date.now()}`,
          text: reaction.text,
          mood: reaction.mood,
        },
      }));
      try {
        await saveCloudGoal(uid, updatedGoal, updatedWallet);
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch {
        set({ syncStatus: 'error' });
      }
    })();

    return true;
  },

  addBill: (input) => {
    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;
      const wallet = get().wallets.find((w) => w.id === input.walletId) || get().wallets[0];
      const bill: RecurringBill = {
        id: `${uid}_b-${Date.now()}`,
        ownerId: uid,
        title: input.title.trim(),
        amount: Math.max(1_000, Math.round(input.amount)),
        dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay))),
        categoryId: input.categoryId,
        walletId: wallet?.id ?? input.walletId,
        updatedAt: new Date().toISOString(),
      };
      set((s) => ({ recurringBills: [...s.recurringBills, bill], syncStatus: 'syncing' }));
      try {
        await saveCloudBill(uid, bill);
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch {
        set({ syncStatus: 'error' });
      }
    })();
  },

  markBillPaid: (billId) => {
    void (async () => {
      const uid = await ensureSignedInUid(get);
      if (!uid) return;
      const bill = get().recurringBills.find((b) => b.id === billId);
      if (!bill) return;
      const currentMonth = getMonthKey();
      if (bill.lastPaidMonth === currentMonth) return;

      const lang = get().settings.language;
      const reaction = getReactionQuote('bill', lang);
      const now = new Date().toISOString();

      const wallet = get().wallets.find((w) => w.id === bill.walletId) || get().wallets[0];
      const updatedBill: RecurringBill = {
        ...bill,
        lastPaidMonth: currentMonth,
        updatedAt: now,
      };
      const updatedWallet = wallet
        ? { ...wallet, balance: Math.max(0, wallet.balance - bill.amount), updatedAt: now }
        : undefined;
      const tx: Transaction = {
        id: `${uid}_tx-bill-${Date.now()}`,
        ownerId: uid,
        type: 'expense',
        amount: bill.amount,
        categoryId: bill.categoryId,
        walletId: updatedWallet?.id ?? bill.walletId,
        title: bill.title,
        note: lang === 'id' ? 'Tagihan rutin lunas' : 'Recurring bill paid',
        date: now,
        updatedAt: now,
      };

      set((s) => ({
        recurringBills: s.recurringBills.map((b) => (b.id === billId ? updatedBill : b)),
        wallets: updatedWallet
          ? s.wallets.map((w) => (w.id === updatedWallet.id ? updatedWallet : w))
          : s.wallets,
        transactions: [tx, ...s.transactions],
        syncStatus: 'syncing',
        floatingNote: {
          id: `note-${Date.now()}`,
          text: reaction.text,
          mood: reaction.mood,
        },
      }));

      try {
        await saveCloudBill(uid, updatedBill, tx, updatedWallet);
        set({ syncStatus: 'synced', lastSyncedAt: new Date().toISOString() });
      } catch {
        set({ syncStatus: 'error' });
      }
    })();
  },

  setLanguage: (language) => {
    const nextSettings = { ...get().settings, language };
    set({ settings: nextSettings });
    void saveDeviceLocalPrefs(nextSettings);
    const uid = auth.currentUser?.uid;
    const user = get().user;
    if (uid && user) {
      void saveCloudUserSettings(uid, user, nextSettings);
    }
  },

  toggleBolaOren: () => {
    const nextSettings = {
      ...get().settings,
      bolaOrenEnabled: !get().settings.bolaOrenEnabled,
    };
    set({ settings: nextSettings });
    const uid = auth.currentUser?.uid;
    const user = get().user;
    if (uid && user) {
      void saveCloudUserSettings(uid, user, nextSettings);
    }
  },

  toggleHideBalance: () => {
    const nextSettings = {
      ...get().settings,
      hideBalance: !get().settings.hideBalance,
    };
    set({ settings: nextSettings });
    const uid = auth.currentUser?.uid;
    const user = get().user;
    if (uid && user) {
      void saveCloudUserSettings(uid, user, nextSettings);
    }
  },

  toggleLitePerformanceMode: () => {
    const nextSettings = {
      ...get().settings,
      litePerformanceMode: !get().settings.litePerformanceMode,
    };
    set({ settings: nextSettings });
    const uid = auth.currentUser?.uid;
    const user = get().user;
    if (uid && user) {
      void saveCloudUserSettings(uid, user, nextSettings);
    }
  },

  enablePin: (pinCode) => {
    if (pinCode.length !== 4) return;
    const nextSettings = { ...get().settings, pinEnabled: true, pinCode };
    set({ settings: nextSettings });
    void saveDeviceLocalPrefs(nextSettings);
  },

  disablePin: () => {
    const nextSettings = { ...get().settings, pinEnabled: false, pinCode: '' };
    set({ locked: false, settings: nextSettings });
    void saveDeviceLocalPrefs(nextSettings);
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

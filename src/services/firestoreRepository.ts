import {
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppSettings,
  Budget,
  CashMeowSnapshot,
  CatAvatarId,
  Category,
  Goal,
  RecurringBill,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/models';
import { OperationType, db, handleFirestoreError } from './firebase';
import {
  mergeByIdTimestamp,
  mergeCloudSettingsWithLocalPin,
} from '../utils/syncMerge';
import { isCloudSyncableAvatarDataUri } from '../utils/avatarPicker';

export { mergeByIdTimestamp, mergeCloudSettingsWithLocalPin };

export interface CloudUserDoc {
  uid: string;
  name: string;
  email: string;
  photoUrl?: string;
  avatarId?: CatAvatarId;
  customAvatarData?: string;
  language: 'id' | 'en';
  bolaOrenEnabled: boolean;
  hideBalance: boolean;
  monthlyBudgetTotal: number;
  litePerformanceMode: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CloudCategoryDoc extends Category {
  categoryKey: string;
}

export interface CloudDataBundle {
  userDoc: CloudUserDoc | null;
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  recurringBills: RecurringBill[];
  categories: CloudCategoryDoc[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function sanitizeOptional<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

export function buildUserDocPayload(
  uid: string,
  profile: {
    name: string;
    email: string;
    photoUrl?: string;
    avatarId?: CatAvatarId;
    customAvatarData?: string;
    createdAt?: string;
  },
  settings: AppSettings
): CloudUserDoc {
  const ts = nowIso();
  const payload: CloudUserDoc = {
    uid,
    name: (profile.name || 'CashMeow User').slice(0, 80),
    email: (profile.email || '').slice(0, 160),
    avatarId: profile.avatarId ?? 'oren',
    language: settings.language,
    bolaOrenEnabled: settings.bolaOrenEnabled,
    hideBalance: settings.hideBalance,
    monthlyBudgetTotal: Math.max(100_000, Math.round(settings.monthlyBudgetTotal || 4_500_000)),
    litePerformanceMode: settings.litePerformanceMode,
    createdAt: profile.createdAt || ts,
    updatedAt: ts,
  };
  if (profile.photoUrl) {
    payload.photoUrl = profile.photoUrl.slice(0, 512);
  }
  if (profile.customAvatarData === '') {
    payload.customAvatarData = '';
  } else if (isCloudSyncableAvatarDataUri(profile.customAvatarData)) {
    payload.customAvatarData = profile.customAvatarData;
  }
  return payload;
}

export async function checkUserAccountExists(uid: string): Promise<boolean> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function bootstrapUserSnapshot(
  uid: string,
  profile: UserProfile,
  initial: CashMeowSnapshot
): Promise<void> {
  const ts = nowIso();
  try {
    const batch = writeBatch(db);
    const userPayload = buildUserDocPayload(
      uid,
      {
        name: profile.name,
        email: profile.email,
        photoUrl: profile.photoUrl,
        createdAt: profile.createdAt || ts,
      },
      initial.settings
    );
    batch.set(doc(db, 'users', uid), sanitizeOptional({ ...userPayload }));

    for (const w of initial.wallets) {
      const id = `${uid}_${w.id}`;
      batch.set(
        doc(db, 'wallets', id),
        sanitizeOptional({
          id,
          ownerId: uid,
          name: w.name.slice(0, 60),
          subtitle: w.subtitle.slice(0, 80),
          type: w.type,
          balance: Math.max(0, Math.round(w.balance)),
          accent: w.accent,
          isPrimary: Boolean(w.isPrimary),
          updatedAt: ts,
        })
      );
    }

    const walletIdMap = new Map(initial.wallets.map((w) => [w.id, `${uid}_${w.id}`]));

    for (const tx of initial.transactions) {
      const id = `${uid}_${tx.id}`;
      batch.set(
        doc(db, 'transactions', id),
        sanitizeOptional({
          id,
          ownerId: uid,
          type: tx.type,
          amount: Math.max(1, Math.round(tx.amount)),
          categoryId: tx.categoryId.slice(0, 40),
          walletId: walletIdMap.get(tx.walletId) ?? tx.walletId,
          toWalletId: tx.toWalletId ? walletIdMap.get(tx.toWalletId) ?? tx.toWalletId : undefined,
          title: tx.title.slice(0, 120),
          note: tx.note ? tx.note.slice(0, 300) : undefined,
          date: tx.date,
          updatedAt: ts,
        })
      );
    }

    for (const b of initial.budgets) {
      const id = `${uid}_${b.categoryId}`;
      batch.set(
        doc(db, 'budgets', id),
        sanitizeOptional({
          id,
          ownerId: uid,
          categoryId: b.categoryId.slice(0, 40),
          limitAmount: Math.max(0, Math.round(b.limitAmount)),
          updatedAt: ts,
        })
      );
    }

    for (const g of initial.goals) {
      const id = `${uid}_${g.id}`;
      batch.set(
        doc(db, 'goals', id),
        sanitizeOptional({
          id,
          ownerId: uid,
          title: g.title.slice(0, 100),
          targetAmount: Math.max(10_000, Math.round(g.targetAmount)),
          currentAmount: Math.max(0, Math.round(g.currentAmount)),
          accent: g.accent,
          emoji: (g.emoji || '🎯').slice(0, 16),
          updatedAt: ts,
        })
      );
    }

    for (const bill of initial.recurringBills) {
      const id = `${uid}_${bill.id}`;
      batch.set(
        doc(db, 'recurringBills', id),
        sanitizeOptional({
          id,
          ownerId: uid,
          title: bill.title.slice(0, 100),
          amount: Math.max(1_000, Math.round(bill.amount)),
          dueDay: Math.max(1, Math.min(31, Math.round(bill.dueDay))),
          categoryId: bill.categoryId.slice(0, 40),
          walletId: walletIdMap.get(bill.walletId) ?? bill.walletId,
          lastPaidMonth: bill.lastPaidMonth,
          updatedAt: ts,
        })
      );
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export type CollectionSliceKey =
  | 'users'
  | 'wallets'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'recurringBills'
  | 'categories';

export function subscribeUserCollections(
  uid: string,
  onChange: (bundle: CloudDataBundle, changedKey: CollectionSliceKey) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const state: CloudDataBundle = {
    userDoc: null,
    wallets: [],
    transactions: [],
    budgets: [],
    goals: [],
    recurringBills: [],
    categories: [],
  };

  let readyCount = 0;
  const readyFlags = new Set<string>();
  const emit = (key: CollectionSliceKey) => {
    if (!readyFlags.has(key)) {
      readyFlags.add(key);
      readyCount = readyFlags.size;
    }
    if (readyCount >= 2) {
      onChange(
        {
          userDoc: state.userDoc,
          wallets: [...state.wallets],
          transactions: [...state.transactions].sort(
            (a, b) => Date.parse(b.date) - Date.parse(a.date)
          ),
          budgets: [...state.budgets],
          goals: [...state.goals],
          recurringBills: [...state.recurringBills],
          categories: [...state.categories],
        },
        key
      );
    }
  };

  const handleErr = (path: string, op: OperationType) => (err: unknown) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        state.userDoc = snap.exists() ? (snap.data() as CloudUserDoc) : null;
        emit('users');
      },
      handleErr(`users/${uid}`, OperationType.GET)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'wallets'), where('ownerId', '==', uid)),
      (snap) => {
        state.wallets = snap.docs.map((d) => ({
          ...(d.data() as Wallet),
          id: d.id,
        }));
        state.wallets.sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)));
        emit('wallets');
      },
      handleErr('wallets', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'transactions'), where('ownerId', '==', uid)),
      (snap) => {
        state.transactions = snap.docs.map((d) => ({
          ...(d.data() as Transaction),
          id: d.id,
        }));
        emit('transactions');
      },
      handleErr('transactions', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'budgets'), where('ownerId', '==', uid)),
      (snap) => {
        state.budgets = snap.docs.map((d) => ({
          ...(d.data() as Budget),
          id: d.id,
        }));
        emit('budgets');
      },
      handleErr('budgets', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'goals'), where('ownerId', '==', uid)),
      (snap) => {
        state.goals = snap.docs.map((d) => ({
          ...(d.data() as Goal),
          id: d.id,
        }));
        emit('goals');
      },
      handleErr('goals', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'recurringBills'), where('ownerId', '==', uid)),
      (snap) => {
        state.recurringBills = snap.docs.map((d) => ({
          ...(d.data() as RecurringBill),
          id: d.id,
        }));
        emit('recurringBills');
      },
      handleErr('recurringBills', OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'categories'), where('ownerId', '==', uid)),
      (snap) => {
        state.categories = snap.docs.map((d) => ({
          ...(d.data() as CloudCategoryDoc),
          id: d.id,
        }));
        emit('categories');
      },
      handleErr('categories', OperationType.LIST)
    )
  );

  return () => {
    for (const u of unsubs) {
      u();
    }
  };
}

export async function saveCloudUserSettings(
  uid: string,
  user: UserProfile,
  settings: AppSettings
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload = buildUserDocPayload(uid, user, settings);
    await setDoc(doc(db, 'users', uid), sanitizeOptional({ ...payload }), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudWallet(uid: string, wallet: Wallet): Promise<void> {
  const path = `wallets/${wallet.id}`;
  try {
    await setDoc(
      doc(db, 'wallets', wallet.id),
      sanitizeOptional({
        id: wallet.id,
        ownerId: uid,
        name: wallet.name.slice(0, 60),
        subtitle: wallet.subtitle.slice(0, 80),
        type: wallet.type,
        balance: Math.max(0, Math.round(wallet.balance)),
        accent: wallet.accent,
        isPrimary: Boolean(wallet.isPrimary),
        updatedAt: nowIso(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudTransactionWithWallets(
  uid: string,
  tx: Transaction,
  affectedWallets: Wallet[]
): Promise<void> {
  const ts = nowIso();
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'transactions', tx.id),
      sanitizeOptional({
        id: tx.id,
        ownerId: uid,
        type: tx.type,
        amount: Math.max(1, Math.round(tx.amount)),
        categoryId: tx.categoryId.slice(0, 40),
        walletId: tx.walletId,
        toWalletId: tx.toWalletId,
        title: tx.title.slice(0, 120),
        note: tx.note ? tx.note.slice(0, 300) : undefined,
        date: tx.date,
        updatedAt: ts,
      })
    );
    for (const w of affectedWallets) {
      batch.set(
        doc(db, 'wallets', w.id),
        sanitizeOptional({
          id: w.id,
          ownerId: uid,
          name: w.name.slice(0, 60),
          subtitle: w.subtitle.slice(0, 80),
          type: w.type,
          balance: Math.max(0, Math.round(w.balance)),
          accent: w.accent,
          isPrimary: Boolean(w.isPrimary),
          updatedAt: ts,
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `transactions/${tx.id}`);
  }
}

export async function deleteCloudTransactionWithWallets(
  uid: string,
  txId: string,
  affectedWallets: Wallet[]
): Promise<void> {
  const ts = nowIso();
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'transactions', txId));
    for (const w of affectedWallets) {
      batch.set(
        doc(db, 'wallets', w.id),
        sanitizeOptional({
          id: w.id,
          ownerId: uid,
          name: w.name.slice(0, 60),
          subtitle: w.subtitle.slice(0, 80),
          type: w.type,
          balance: Math.max(0, Math.round(w.balance)),
          accent: w.accent,
          isPrimary: Boolean(w.isPrimary),
          updatedAt: ts,
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `transactions/${txId}`);
  }
}

export async function saveCloudBudget(uid: string, budget: Budget): Promise<void> {
  const id = `${uid}_${budget.categoryId}`;
  const path = `budgets/${id}`;
  try {
    await setDoc(
      doc(db, 'budgets', id),
      sanitizeOptional({
        id,
        ownerId: uid,
        categoryId: budget.categoryId.slice(0, 40),
        limitAmount: Math.max(0, Math.round(budget.limitAmount)),
        updatedAt: nowIso(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudGoal(
  uid: string,
  goal: Goal,
  affectedWallet?: Wallet
): Promise<void> {
  const ts = nowIso();
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'goals', goal.id),
      sanitizeOptional({
        id: goal.id,
        ownerId: uid,
        title: goal.title.slice(0, 100),
        targetAmount: Math.max(10_000, Math.round(goal.targetAmount)),
        currentAmount: Math.max(0, Math.round(goal.currentAmount)),
        accent: goal.accent,
        emoji: (goal.emoji || '🎯').slice(0, 16),
        updatedAt: ts,
      })
    );
    if (affectedWallet) {
      batch.set(
        doc(db, 'wallets', affectedWallet.id),
        sanitizeOptional({
          id: affectedWallet.id,
          ownerId: uid,
          name: affectedWallet.name.slice(0, 60),
          subtitle: affectedWallet.subtitle.slice(0, 80),
          type: affectedWallet.type,
          balance: Math.max(0, Math.round(affectedWallet.balance)),
          accent: affectedWallet.accent,
          isPrimary: Boolean(affectedWallet.isPrimary),
          updatedAt: ts,
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `goals/${goal.id}`);
  }
}

export async function saveCloudBill(
  uid: string,
  bill: RecurringBill,
  paymentTx?: Transaction,
  affectedWallet?: Wallet
): Promise<void> {
  const ts = nowIso();
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'recurringBills', bill.id),
      sanitizeOptional({
        id: bill.id,
        ownerId: uid,
        title: bill.title.slice(0, 100),
        amount: Math.max(1_000, Math.round(bill.amount)),
        dueDay: Math.max(1, Math.min(31, Math.round(bill.dueDay))),
        categoryId: bill.categoryId.slice(0, 40),
        walletId: bill.walletId,
        lastPaidMonth: bill.lastPaidMonth,
        updatedAt: ts,
      })
    );
    if (paymentTx) {
      batch.set(
        doc(db, 'transactions', paymentTx.id),
        sanitizeOptional({
          id: paymentTx.id,
          ownerId: uid,
          type: paymentTx.type,
          amount: Math.max(1, Math.round(paymentTx.amount)),
          categoryId: paymentTx.categoryId.slice(0, 40),
          walletId: paymentTx.walletId,
          title: paymentTx.title.slice(0, 120),
          note: paymentTx.note ? paymentTx.note.slice(0, 300) : undefined,
          date: paymentTx.date,
          updatedAt: ts,
        })
      );
    }
    if (affectedWallet) {
      batch.set(
        doc(db, 'wallets', affectedWallet.id),
        sanitizeOptional({
          id: affectedWallet.id,
          ownerId: uid,
          name: affectedWallet.name.slice(0, 60),
          subtitle: affectedWallet.subtitle.slice(0, 80),
          type: affectedWallet.type,
          balance: Math.max(0, Math.round(affectedWallet.balance)),
          accent: affectedWallet.accent,
          isPrimary: Boolean(affectedWallet.isPrimary),
          updatedAt: ts,
        })
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `recurringBills/${bill.id}`);
  }
}

export async function saveCloudCategory(
  uid: string,
  categoryKey: string,
  category: Category
): Promise<void> {
  const cleanKey = categoryKey.slice(0, 60);
  const id = `${uid}_${cleanKey}`;
  const path = `categories/${id}`;
  try {
    await setDoc(
      doc(db, 'categories', id),
      sanitizeOptional({
        id,
        ownerId: uid,
        categoryKey: cleanKey,
        nameId: category.nameId.slice(0, 60),
        nameEn: category.nameEn.slice(0, 60),
        type: category.type,
        icon: category.icon,
        color: category.color.slice(0, 20),
        softBg: category.softBg.slice(0, 20),
        keywords: (category.keywords || []).slice(0, 25).map((k) => k.slice(0, 32)),
        hidden: Boolean(category.hidden),
        updatedAt: nowIso(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudDocument(
  collectionName: 'wallets' | 'transactions' | 'budgets' | 'goals' | 'recurringBills' | 'categories',
  id: string
): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

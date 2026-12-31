import React, { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  CheckCircle2,
  EyeOff,
  Fingerprint,
  Globe,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Receipt,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatIDR, getMonthKey } from '../utils/format';
import { Goal, RecurringBill } from '../types/models';
import { UserAvatar } from '../components/CatAvatar';
import { LiquidGlass } from '../components/LiquidGlass';
import { KeyboardModalSheet } from '../components/KeyboardModalSheet';

const GOAL_EMOJIS = ['🎯', '✈️', '💻', '🏠', '🚗', '📱', '🎓', '💍', '🛡️', '🏖️'];

interface TargetSettingsScreenProps {
  openDepositTrigger?: number;
  onRequestPinSetup: () => void;
}

export const TargetSettingsScreen = React.memo(function TargetSettingsScreen({
  openDepositTrigger,
  onRequestPinSetup,
}: TargetSettingsScreenProps) {
  const { gutter, bottomScrollPadding, scaleFont, isSmallPhone } = useResponsive();
  const user = useCashMeowStore((s) => s.user);
  const isAuthenticated = useCashMeowStore((s) => s.isAuthenticated);
  const syncStatus = useCashMeowStore((s) => s.syncStatus);
  const lastSyncedAt = useCashMeowStore((s) => s.lastSyncedAt);
  const goals = useCashMeowStore((s) => s.goals);
  const recurringBills = useCashMeowStore((s) => s.recurringBills);
  const wallets = useCashMeowStore((s) => s.wallets);
  const categories = useCashMeowStore((s) => s.categories);
  const settings = useCashMeowStore((s) => s.settings);
  const addGoal = useCashMeowStore((s) => s.addGoal);
  const updateGoal = useCashMeowStore((s) => s.updateGoal);
  const deleteGoal = useCashMeowStore((s) => s.deleteGoal);
  const depositToGoal = useCashMeowStore((s) => s.depositToGoal);
  const addBill = useCashMeowStore((s) => s.addBill);
  const updateBill = useCashMeowStore((s) => s.updateBill);
  const deleteBill = useCashMeowStore((s) => s.deleteBill);
  const markBillPaid = useCashMeowStore((s) => s.markBillPaid);
  const unmarkBillPaid = useCashMeowStore((s) => s.unmarkBillPaid);
  const setLanguage = useCashMeowStore((s) => s.setLanguage);
  const toggleBolaOren = useCashMeowStore((s) => s.toggleBolaOren);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const toggleLitePerformanceMode = useCashMeowStore((s) => s.toggleLitePerformanceMode);
  const disablePin = useCashMeowStore((s) => s.disablePin);
  const setBiometricEnabled = useCashMeowStore((s) => s.setBiometricEnabled);
  const setMonthlyBudgetTotal = useCashMeowStore((s) => s.setMonthlyBudgetTotal);
  const signInWithGoogleAccount = useCashMeowStore((s) => s.signInWithGoogleAccount);
  const signOutAccount = useCashMeowStore((s) => s.signOutAccount);

  // Add / Edit Goal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('0');
  const [goalEmoji, setGoalEmoji] = useState('🎯');
  const [goalAccent, setGoalAccent] = useState<Goal['accent']>('sage');

  // Deposit to Goal state
  const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
  const [depositWalletId, setDepositWalletId] = useState(wallets[0]?.id ?? '');
  const [depositAmount, setDepositAmount] = useState('250000');

  // Add / Edit Bill state
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('15');
  const [billCategoryId, setBillCategoryId] = useState('housing');
  const [billWalletId, setBillWalletId] = useState(wallets[0]?.id ?? '');

  const [budgetEdit, setBudgetEdit] = useState(String(settings.monthlyBudgetTotal));
  const [biometricError, setBiometricError] = useState('');

  // Guard trigger with ref so Firestore updates NEVER re-open the Setor modal randomly!
  const lastDepositTriggerRef = useRef(0);

  React.useEffect(() => {
    if (
      openDepositTrigger &&
      openDepositTrigger > lastDepositTriggerRef.current &&
      goals.length > 0
    ) {
      lastDepositTriggerRef.current = openDepositTrigger;
      setDepositGoal(goals[0]);
      setDepositWalletId(wallets[0]?.id ?? '');
    }
  }, [openDepositTrigger, goals, wallets]);

  React.useEffect(() => {
    setBudgetEdit(String(settings.monthlyBudgetTotal));
  }, [settings.monthlyBudgetTotal]);

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const currentMonth = getMonthKey();

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalCurrent('0');
    setGoalEmoji('🎯');
    setGoalAccent(goals.length % 2 === 0 ? 'sage' : 'caramel');
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: Goal) => {
    setEditingGoal(g);
    setGoalTitle(g.title);
    setGoalTarget(String(g.targetAmount));
    setGoalCurrent(String(g.currentAmount));
    setGoalEmoji(g.emoji || '🎯');
    setGoalAccent(g.accent);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = () => {
    const target = parseInt(goalTarget.replace(/[^\d]/g, ''), 10) || 0;
    const current = Math.max(0, parseInt(goalCurrent.replace(/[^\d]/g, ''), 10) || 0);
    if (!goalTitle.trim() || target <= 0) return;

    if (editingGoal) {
      updateGoal(editingGoal.id, {
        title: goalTitle,
        targetAmount: target,
        currentAmount: current,
        emoji: goalEmoji,
        accent: goalAccent,
      });
    } else {
      addGoal({
        title: goalTitle,
        targetAmount: target,
        emoji: goalEmoji,
        accent: goalAccent,
      });
    }
    setGoalModalOpen(false);
    setEditingGoal(null);
  };

  const handleDeleteGoal = (id: string) => {
    deleteGoal(id);
    if (editingGoal?.id === id) {
      setGoalModalOpen(false);
      setEditingGoal(null);
    }
  };

  const handleDeposit = () => {
    if (!depositGoal) return;
    const amt = parseInt(depositAmount.replace(/[^\d]/g, ''), 10) || 0;
    if (amt <= 0) return;
    const ok = depositToGoal(depositGoal.id, depositWalletId || wallets[0]?.id || '', amt);
    if (ok) {
      setDepositGoal(null);
    }
  };

  const openAddBill = () => {
    setEditingBill(null);
    setBillTitle('');
    setBillAmount('');
    setBillDueDay('15');
    setBillCategoryId(expenseCategories[0]?.id ?? 'housing');
    setBillWalletId(wallets[0]?.id ?? '');
    setBillModalOpen(true);
  };

  const openEditBill = (b: RecurringBill) => {
    setEditingBill(b);
    setBillTitle(b.title);
    setBillAmount(String(b.amount));
    setBillDueDay(String(b.dueDay));
    setBillCategoryId(b.categoryId || 'housing');
    setBillWalletId(b.walletId || wallets[0]?.id || '');
    setBillModalOpen(true);
  };

  const handleSaveBill = () => {
    const amt = parseInt(billAmount.replace(/[^\d]/g, ''), 10) || 0;
    const day = Math.min(31, Math.max(1, parseInt(billDueDay.replace(/[^\d]/g, ''), 10) || 1));
    if (!billTitle.trim() || amt <= 0) return;

    const payload = {
      title: billTitle,
      amount: amt,
      dueDay: day,
      categoryId: billCategoryId || 'housing',
      walletId: billWalletId || wallets[0]?.id || '',
    };

    if (editingBill) {
      updateBill(editingBill.id, payload);
    } else {
      addBill(payload);
    }
    setBillModalOpen(false);
    setEditingBill(null);
  };

  const handleDeleteBill = (id: string) => {
    deleteBill(id);
    if (editingBill?.id === id) {
      setBillModalOpen(false);
      setEditingBill(null);
    }
  };

  const handleTogglePin = (nextVal: boolean) => {
    if (nextVal) {
      onRequestPinSetup();
    } else {
      disablePin();
    }
  };

  const handleToggleBiometric = async (nextVal: boolean) => {
    setBiometricError('');
    if (!nextVal) {
      setBiometricEnabled(false);
      return;
    }
    if (Platform.OS === 'web') {
      setBiometricError(translate(lang, 'biometricUnavailable'));
      return;
    }
    try {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHw || !enrolled) {
        setBiometricError(translate(lang, 'biometricUnavailable'));
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: translate(lang, 'biometricLockLabel'),
        cancelLabel: translate(lang, 'cancel'),
      });
      if (res.success) {
        setBiometricEnabled(true);
      }
    } catch {
      setBiometricError(translate(lang, 'biometricUnavailable'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'android' ? 16 : 0}
    >
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: gutter,
          paddingTop: 10,
          paddingBottom: bottomScrollPadding + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[styles.title, { fontSize: scaleFont(23) }]}>
            {translate(lang, 'targetTitle')}
          </Text>
          <Text style={styles.subtitle}>{translate(lang, 'targetSubtitle')}</Text>
        </View>
        <LiquidGlass radius={22} variant="caramel" contentStyle={styles.avatarRing}>
          <UserAvatar
            avatarId={user?.avatarId}
            customPhotoUri={user?.customAvatarData}
            mood="sultan"
            size={36}
          />
        </LiquidGlass>
      </View>

      {/* Savings Goals Section */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Target size={17} color={Colors.caramelText} />
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
            {translate(lang, 'savingsGoals')}
          </Text>
        </View>
        <Pressable onPress={openAddGoal}>
          <LiquidGlass radius={Radii.pill} variant="orb" contentStyle={styles.miniAddPill}>
            <Plus size={13} color={Colors.textPrimary} />
            <Text style={styles.miniAddText}>{translate(lang, 'addGoal')}</Text>
          </LiquidGlass>
        </Pressable>
      </View>

      <View style={styles.stackGap}>
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
          const fill = g.accent === 'sage' ? Colors.sage : Colors.caramel;
          const softBg = g.accent === 'sage' ? Colors.sageSoft : Colors.caramelSoft;

          return (
            <LiquidGlass key={g.id} radius={Radii.lg} variant="card" contentStyle={styles.goalCard}>
              <View style={styles.goalTop}>
                <View style={styles.goalLeft}>
                  <View style={[styles.goalEmojiBox, { backgroundColor: softBg }]}>
                    <Text style={{ fontSize: 18 }}>{g.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.goalTitle} numberOfLines={1}>
                      {g.title}
                    </Text>
                    <Text style={[styles.goalSub, TabularNumStyle]} numberOfLines={1}>
                      {formatIDR(g.currentAmount, hidden)} / {formatIDR(g.targetAmount, hidden)}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardActionRow}>
                  <Pressable
                    onPress={() => openEditGoal(g)}
                    hitSlop={6}
                    style={styles.miniIconBtn}
                    accessibilityLabel={`Edit ${g.title}`}
                  >
                    <Pencil size={13} color={Colors.caramelDark} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setDepositGoal(g);
                      setDepositWalletId(wallets[0]?.id ?? '');
                    }}
                    style={styles.depositBtn}
                  >
                    <Text style={styles.depositBtnText}>{translate(lang, 'deposit')}</Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: fill }]} />
              </View>
              <View style={styles.goalFooterRow}>
                <Pressable
                  onPress={() => handleDeleteGoal(g.id)}
                  hitSlop={6}
                  style={styles.inlineDeleteLink}
                >
                  <Trash2 size={12} color={Colors.roseText} />
                  <Text style={styles.inlineDeleteText}>{translate(lang, 'delete')}</Text>
                </Pressable>
                <Text style={[styles.goalPct, TabularNumStyle]}>{pct}%</Text>
              </View>
            </LiquidGlass>
          );
        })}
      </View>

      {/* Recurring Bills Section */}
      <View style={[styles.sectionHeader, { marginTop: 22 }]}>
        <View style={styles.sectionTitleRow}>
          <Receipt size={17} color={Colors.caramelText} />
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
            {translate(lang, 'recurringBills')}
          </Text>
        </View>
        <Pressable onPress={openAddBill}>
          <LiquidGlass radius={Radii.pill} variant="orb" contentStyle={styles.miniAddPill}>
            <Plus size={13} color={Colors.textPrimary} />
            <Text style={styles.miniAddText}>{translate(lang, 'addBill')}</Text>
          </LiquidGlass>
        </Pressable>
      </View>

      <View style={styles.stackGap}>
        {recurringBills.map((bill) => {
          const isPaid = bill.lastPaidMonth === currentMonth;
          return (
            <LiquidGlass key={bill.id} radius={18} variant="card" contentStyle={styles.billRowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.billTitle} numberOfLines={1}>
                  {bill.title}
                </Text>
                <Text style={[styles.billSub, TabularNumStyle]}>
                  {formatIDR(bill.amount, hidden)} • {translate(lang, 'dueDay', { day: bill.dueDay })}
                </Text>
              </View>
              <View style={styles.cardActionRow}>
                <Pressable
                  onPress={() => openEditBill(bill)}
                  hitSlop={6}
                  style={styles.miniIconBtn}
                  accessibilityLabel={`Edit ${bill.title}`}
                >
                  <Pencil size={13} color={Colors.caramelDark} />
                </Pressable>
                {isPaid ? (
                  <Pressable onPress={() => unmarkBillPaid(bill.id)} style={styles.paidBadge}>
                    <CheckCircle2 size={14} color={Colors.sageText} />
                    <Text style={styles.paidText}>{translate(lang, 'paid')}</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => markBillPaid(bill.id)} style={styles.markPaidBtn}>
                    <Text style={styles.markPaidText}>{translate(lang, 'markPaid')}</Text>
                  </Pressable>
                )}
              </View>
            </LiquidGlass>
          );
        })}
      </View>

      {/* Google Account & Cloud Sync Section */}
      <Text style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 24, marginBottom: 12 }]}>
        {translate(lang, 'accountSectionTitle')}
      </Text>

      <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.settingsCard}>
        <View style={styles.settingRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.settingLabel}>
              {isAuthenticated ? user?.name || 'Google Account' : translate(lang, 'accountNotConnected')}
            </Text>
            <Text style={styles.settingDesc}>
              {isAuthenticated
                ? translate(lang, 'accountConnectedAs', { email: user?.email || '' })
                : translate(lang, 'syncBannerGuestDesc')}
            </Text>
            {isAuthenticated && !!lastSyncedAt && (
              <Text style={[styles.settingDesc, { color: Colors.sageText, marginTop: 2 }]}>
                ●{' '}
                {translate(lang, 'accountLastSync', {
                  time: new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                })}
              </Text>
            )}
          </View>
          <View
            style={{
              backgroundColor: isAuthenticated ? Colors.sageSoft : Colors.caramelSoft,
              borderRadius: Radii.pill,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: isAuthenticated ? Colors.sageText : Colors.caramelDark,
              }}
            >
              {syncStatus === 'synced'
                ? translate(lang, 'syncStatusSynced')
                : syncStatus === 'syncing'
                ? translate(lang, 'syncStatusSyncing')
                : translate(lang, 'syncStatusPreview')}
            </Text>
          </View>
        </View>

        {!isAuthenticated && (
          <Pressable
            onPress={() => void signInWithGoogleAccount()}
            style={[styles.submitBtn, { marginTop: 12 }]}
          >
            <Text style={styles.submitBtnText}>{translate(lang, 'authGoogleCta')}</Text>
          </Pressable>
        )}
      </LiquidGlass>

      {/* Settings Section */}
      <Text style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 24, marginBottom: 12 }]}>
        {translate(lang, 'settings')}
      </Text>

      <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.settingsCard}>
        {/* Bilingual ID | EN Switcher */}
        <View style={[styles.settingRow, isSmallPhone && { flexWrap: 'wrap' }]}>
          <View style={styles.settingLeft}>
            <Globe size={18} color={Colors.caramelText} />
            <Text style={styles.settingLabel}>{translate(lang, 'languageLabel')}</Text>
          </View>
          <View style={styles.langPill}>
            <Pressable
              onPress={() => setLanguage('id')}
              style={[styles.langBtn, lang === 'id' && styles.langBtnActive]}
            >
              <Text style={[styles.langBtnText, lang === 'id' && styles.langBtnTextActive]}>
                Bahasa ID
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage('en')}
              style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
            >
              <Text style={[styles.langBtnText, lang === 'en' && styles.langBtnTextActive]}>
                English
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Bola Oren Toggle */}
        <View style={[styles.settingRow, styles.settingDivider]}>
          <View style={[styles.settingLeft, { flex: 1 }]}>
            <Sparkles size={18} color={Colors.caramelText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{translate(lang, 'bolaOrenLabel')}</Text>
              <Text style={styles.settingDesc}>{translate(lang, 'bolaOrenDesc')}</Text>
            </View>
          </View>
          <Switch
            value={settings.bolaOrenEnabled}
            onValueChange={toggleBolaOren}
            trackColor={{ false: Colors.cardSoft, true: Colors.caramel }}
            thumbColor={Colors.white}
          />
        </View>

        {/* Hide Balance Toggle */}
        <View style={[styles.settingRow, styles.settingDivider]}>
          <View style={[styles.settingLeft, { flex: 1 }]}>
            <EyeOff size={18} color={Colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{translate(lang, 'hideBalanceLabel')}</Text>
              <Text style={styles.settingDesc}>{translate(lang, 'hideBalanceDesc')}</Text>
            </View>
          </View>
          <Switch
            value={settings.hideBalance}
            onValueChange={toggleHideBalance}
            trackColor={{ false: Colors.cardSoft, true: Colors.sage }}
            thumbColor={Colors.white}
          />
        </View>

        {/* PIN Lock Toggle — Entire Row 1-Tap Pressable + Change PIN shortcut */}
        <Pressable
          onPress={() => handleTogglePin(!settings.pinEnabled)}
          style={[styles.settingRow, styles.settingDivider]}
        >
          <View style={[styles.settingLeft, { flex: 1 }]}>
            <Lock size={18} color={Colors.sageText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{translate(lang, 'pinLockLabel')}</Text>
              <Text style={styles.settingDesc}>{translate(lang, 'pinLockDesc')}</Text>
              {settings.pinEnabled && (
                <Pressable onPress={onRequestPinSetup} style={styles.changePinLink} hitSlop={6}>
                  <Text style={styles.changePinText}>{translate(lang, 'changePin')}</Text>
                </Pressable>
              )}
            </View>
          </View>
          <Switch
            value={settings.pinEnabled}
            onValueChange={handleTogglePin}
            trackColor={{ false: Colors.cardSoft, true: Colors.sage }}
            thumbColor={Colors.white}
          />
        </Pressable>

        {/* Fingerprint / Biometric Lock Toggle */}
        <View style={styles.settingDivider}>
          <Pressable
            onPress={() => void handleToggleBiometric(!settings.biometricEnabled)}
            style={styles.settingRow}
          >
            <View style={[styles.settingLeft, { flex: 1 }]}>
              <Fingerprint size={18} color={Colors.caramelDark} />
              <View style={{ flex: 1 }}>
                <Text style={styles.settingLabel}>{translate(lang, 'biometricLockLabel')}</Text>
                <Text style={styles.settingDesc}>{translate(lang, 'biometricLockDesc')}</Text>
              </View>
            </View>
            <Switch
              value={settings.biometricEnabled}
              onValueChange={(val) => void handleToggleBiometric(val)}
              trackColor={{ false: Colors.cardSoft, true: Colors.sage }}
              thumbColor={Colors.white}
            />
          </Pressable>
          {!!biometricError && (
            <Text style={styles.biometricErrText}>{biometricError}</Text>
          )}
        </View>

        {/* Lite Performance Mode Toggle */}
        <View style={[styles.settingRow, styles.settingDivider]}>
          <View style={[styles.settingLeft, { flex: 1 }]}>
            <Zap size={18} color={Colors.caramelText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{translate(lang, 'liteModeLabel')}</Text>
              <Text style={styles.settingDesc}>{translate(lang, 'liteModeDesc')}</Text>
            </View>
          </View>
          <Switch
            value={settings.litePerformanceMode}
            onValueChange={toggleLitePerformanceMode}
            trackColor={{ false: Colors.cardSoft, true: Colors.caramel }}
            thumbColor={Colors.white}
          />
        </View>

        {/* Monthly Budget Limit */}
        <View style={[styles.settingDivider, { paddingTop: 12 }]}>
          <Text style={styles.settingLabel}>{translate(lang, 'monthlyBudgetSetting')}</Text>
          <View style={styles.budgetEditRow}>
            <TextInput
              value={budgetEdit}
              onChangeText={setBudgetEdit}
              keyboardType="numeric"
              style={[styles.budgetInput, TabularNumStyle]}
            />
            <Pressable
              onPress={() => {
                const n = parseInt(budgetEdit.replace(/[^\d]/g, ''), 10) || 4_500_000;
                setMonthlyBudgetTotal(n);
              }}
              style={styles.budgetSaveBtn}
            >
              <Text style={styles.budgetSaveText}>{translate(lang, 'save')}</Text>
            </Pressable>
          </View>
        </View>

        {/* Sign Out / Sign In Google */}
        {isAuthenticated ? (
          <Pressable
            onPress={() => void signOutAccount()}
            style={[styles.logoutRow, styles.settingDivider]}
          >
            <LogOut size={17} color={Colors.roseText} />
            <Text style={styles.logoutText}>{translate(lang, 'signOutGoogle')}</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => void signInWithGoogleAccount()}
            style={[styles.logoutRow, styles.settingDivider]}
          >
            <Text style={[styles.logoutText, { color: Colors.caramelDark }]}>
              {translate(lang, 'signInGoogleShort')}
            </Text>
          </Pressable>
        )}
      </LiquidGlass>

      <Text
        style={{
          textAlign: 'center',
          fontSize: 11.5,
          fontWeight: '700',
          color: Colors.textMuted,
          marginTop: 16,
        }}
      >
        CashMeow v1.0.1
      </Text>

      {/* Add / Edit Goal Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={goalModalOpen}
        title={editingGoal ? translate(lang, 'editGoal') : translate(lang, 'addGoal')}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
      >
        <Text style={styles.sheetLabel}>{translate(lang, 'goalTitlePlaceholder')}</Text>
        <TextInput
          value={goalTitle}
          onChangeText={setGoalTitle}
          placeholder={translate(lang, 'goalTitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.sheetLabel}>{translate(lang, 'goalTargetLabel')}</Text>
        <TextInput
          value={goalTarget}
          onChangeText={setGoalTarget}
          keyboardType="numeric"
          placeholder="5000000"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, TabularNumStyle]}
        />

        {editingGoal && (
          <>
            <Text style={styles.sheetLabel}>{translate(lang, 'currentSavedLabel')}</Text>
            <TextInput
              value={goalCurrent}
              onChangeText={setGoalCurrent}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={Colors.textMuted}
              style={[styles.input, TabularNumStyle]}
            />
          </>
        )}

        <Text style={styles.sheetLabel}>{lang === 'id' ? 'Ikon Target' : 'Goal Emoji'}</Text>
        <View style={styles.emojiGrid}>
          {GOAL_EMOJIS.map((em) => (
            <Pressable
              key={em}
              onPress={() => setGoalEmoji(em)}
              style={[styles.emojiChoice, goalEmoji === em && styles.emojiChoiceActive]}
            >
              <Text style={{ fontSize: 18 }}>{em}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.accentToggleRow}>
          {(['sage', 'caramel'] as const).map((acc) => (
            <Pressable
              key={acc}
              onPress={() => setGoalAccent(acc)}
              style={[
                styles.accentChoice,
                goalAccent === acc && {
                  backgroundColor: acc === 'sage' ? Colors.sage : Colors.caramel,
                  borderColor: acc === 'sage' ? Colors.sage : Colors.caramel,
                },
              ]}
            >
              <Text
                style={[
                  styles.accentChoiceText,
                  goalAccent === acc && { color: Colors.white },
                ]}
              >
                {acc === 'sage' ? 'Sage' : 'Caramel'}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={handleSaveGoal} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>
            {editingGoal ? translate(lang, 'save') : translate(lang, 'saveGoal')}
          </Text>
        </Pressable>

        {editingGoal && (
          <Pressable
            onPress={() => handleDeleteGoal(editingGoal.id)}
            style={styles.deleteDangerBtn}
          >
            <Trash2 size={15} color={Colors.roseText} />
            <Text style={styles.deleteDangerText}>{translate(lang, 'deleteGoal')}</Text>
          </Pressable>
        )}
      </KeyboardModalSheet>

      {/* Deposit to Goal Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={!!depositGoal}
        title={translate(lang, 'depositToGoal', { title: depositGoal?.title ?? '' })}
        onClose={() => setDepositGoal(null)}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, marginBottom: 12 }}
        >
          {wallets.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => setDepositWalletId(w.id)}
              style={[styles.walletChip, depositWalletId === w.id && styles.walletChipActive]}
            >
              <Text
                style={[
                  styles.walletChipText,
                  depositWalletId === w.id && { color: Colors.white },
                ]}
              >
                {w.name} ({formatIDR(w.balance, hidden)})
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          value={depositAmount}
          onChangeText={setDepositAmount}
          keyboardType="numeric"
          placeholder="250000"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, TabularNumStyle]}
        />
        <Pressable onPress={handleDeposit} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'depositCta')}</Text>
        </Pressable>
      </KeyboardModalSheet>

      {/* Add / Edit Bill Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={billModalOpen}
        title={editingBill ? translate(lang, 'editBill') : translate(lang, 'addBill')}
        onClose={() => {
          setBillModalOpen(false);
          setEditingBill(null);
        }}
      >
        <Text style={styles.sheetLabel}>{translate(lang, 'billTitlePlaceholder')}</Text>
        <TextInput
          value={billTitle}
          onChangeText={setBillTitle}
          placeholder={translate(lang, 'billTitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.sheetLabel}>{translate(lang, 'amount')}</Text>
        <TextInput
          value={billAmount}
          onChangeText={setBillAmount}
          keyboardType="numeric"
          placeholder="350000"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, TabularNumStyle]}
        />

        <Text style={styles.sheetLabel}>{translate(lang, 'billDueDayLabel')}</Text>
        <TextInput
          value={billDueDay}
          onChangeText={setBillDueDay}
          keyboardType="numeric"
          placeholder="15"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, TabularNumStyle]}
        />

        <Text style={styles.sheetLabel}>{translate(lang, 'billCategoryLabel')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, marginBottom: 6 }}
        >
          {expenseCategories.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setBillCategoryId(c.id)}
              style={[styles.walletChip, billCategoryId === c.id && styles.walletChipActive]}
            >
              <Text
                style={[
                  styles.walletChipText,
                  billCategoryId === c.id && { color: Colors.white },
                ]}
              >
                {lang === 'id' ? c.nameId : c.nameEn}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.sheetLabel}>{translate(lang, 'billWalletLabel')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, marginBottom: 6 }}
        >
          {wallets.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => setBillWalletId(w.id)}
              style={[styles.walletChip, billWalletId === w.id && styles.walletChipActive]}
            >
              <Text
                style={[
                  styles.walletChipText,
                  billWalletId === w.id && { color: Colors.white },
                ]}
              >
                {w.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Pressable onPress={handleSaveBill} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>
            {editingBill ? translate(lang, 'save') : translate(lang, 'saveBill')}
          </Text>
        </Pressable>

        {editingBill && (
          <Pressable
            onPress={() => handleDeleteBill(editingBill.id)}
            style={styles.deleteDangerBtn}
          >
            <Trash2 size={15} color={Colors.roseText} />
            <Text style={styles.deleteDangerText}>{translate(lang, 'deleteBill')}</Text>
          </Pressable>
        )}
      </KeyboardModalSheet>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  title: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  avatarRing: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  miniAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  miniAddText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  stackGap: {
    gap: 10,
  },
  goalCard: {
    padding: 15,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  goalLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  goalEmojiBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  goalSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  depositBtn: {
    backgroundColor: Colors.caramelSoft,
    borderRadius: Radii.pill,
    paddingVertical: 7,
    paddingHorizontal: 13,
  },
  depositBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.caramelText,
  },
  progressTrack: {
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(122, 109, 99, 0.12)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  goalPct: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 6,
    textAlign: 'right',
  },
  billRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  billTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  billSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.sageSoft,
    borderRadius: Radii.pill,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  paidText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.sageText,
  },
  markPaidBtn: {
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 13,
  },
  markPaidText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.white,
  },
  settingsCard: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 10,
  },
  settingDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  settingDesc: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: Colors.glassBorderSubtle,
    borderRadius: Radii.pill,
    padding: 3,
  },
  langBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
  },
  langBtnActive: {
    backgroundColor: Colors.caramel,
  },
  langBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  langBtnTextActive: {
    color: Colors.white,
  },
  budgetEditRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 12,
  },
  budgetInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.divider,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  budgetSaveBtn: {
    backgroundColor: Colors.caramel,
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  budgetSaveText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  logoutText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.roseText,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.glassBackdrop,
    justifyContent: 'flex-end',
    padding: 10,
  },
  modalGlassWrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  modalSheet: {
    padding: 20,
    paddingBottom: 24,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  walletChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  walletChipActive: {
    backgroundColor: Colors.caramel,
    borderColor: Colors.caramel,
  },
  walletChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  submitBtn: {
    marginTop: 16,
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  miniIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.caramelSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  inlineDeleteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  inlineDeleteText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.roseText,
  },
  changePinLink: {
    marginTop: 5,
    alignSelf: 'flex-start',
    backgroundColor: Colors.caramelSoft,
    borderRadius: Radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  changePinText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.caramelDark,
  },
  biometricErrText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.roseText,
    paddingBottom: 10,
  },
  sheetLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 10,
    marginBottom: 6,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  emojiChoice: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.white,
    borderWidth: 1.2,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiChoiceActive: {
    backgroundColor: Colors.caramelSoft,
    borderColor: Colors.caramel,
  },
  accentToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  accentChoice: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.white,
    borderWidth: 1.2,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
  },
  accentChoiceText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  deleteDangerBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.roseSoft,
    borderWidth: 1.2,
    borderColor: '#F7C2C2',
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  deleteDangerText: {
    color: Colors.roseText,
    fontSize: 13.5,
    fontWeight: '800',
  },
});

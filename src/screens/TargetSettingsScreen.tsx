import React, { useState } from 'react';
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
import {
  CheckCircle2,
  EyeOff,
  Globe,
  Lock,
  LogOut,
  Plus,
  Receipt,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatIDR, getMonthKey } from '../utils/format';
import { Goal } from '../types/models';
import { KucingOren } from '../components/KucingOren';
import { LiquidGlass } from '../components/LiquidGlass';
import { KeyboardModalSheet } from '../components/KeyboardModalSheet';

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
  const settings = useCashMeowStore((s) => s.settings);
  const addGoal = useCashMeowStore((s) => s.addGoal);
  const depositToGoal = useCashMeowStore((s) => s.depositToGoal);
  const addBill = useCashMeowStore((s) => s.addBill);
  const markBillPaid = useCashMeowStore((s) => s.markBillPaid);
  const setLanguage = useCashMeowStore((s) => s.setLanguage);
  const toggleBolaOren = useCashMeowStore((s) => s.toggleBolaOren);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const toggleLitePerformanceMode = useCashMeowStore((s) => s.toggleLitePerformanceMode);
  const disablePin = useCashMeowStore((s) => s.disablePin);
  const setMonthlyBudgetTotal = useCashMeowStore((s) => s.setMonthlyBudgetTotal);
  const signInWithGoogleAccount = useCashMeowStore((s) => s.signInWithGoogleAccount);
  const signOutAccount = useCashMeowStore((s) => s.signOutAccount);
  const loadSampleDataToCloud = useCashMeowStore((s) => s.loadSampleDataToCloud);

  const [addGoalOpen, setAddGoalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
  const [depositWalletId, setDepositWalletId] = useState(wallets[0]?.id ?? '');
  const [depositAmount, setDepositAmount] = useState('250000');

  const [addBillOpen, setAddBillOpen] = useState(false);
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('15');

  const [budgetEdit, setBudgetEdit] = useState(String(settings.monthlyBudgetTotal));

  React.useEffect(() => {
    if (openDepositTrigger && goals.length > 0) {
      setDepositGoal(goals[0]);
      setDepositWalletId(wallets[0]?.id ?? '');
    }
  }, [openDepositTrigger, goals, wallets]);

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const currentMonth = getMonthKey();

  const handleAddGoal = () => {
    const target = parseInt(goalTarget.replace(/[^\d]/g, ''), 10) || 0;
    if (!goalTitle.trim() || target <= 0) return;
    addGoal({
      title: goalTitle,
      targetAmount: target,
      emoji: '🎯',
      accent: goals.length % 2 === 0 ? 'sage' : 'caramel',
    });
    setGoalTitle('');
    setGoalTarget('');
    setAddGoalOpen(false);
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

  const handleAddBill = () => {
    const amt = parseInt(billAmount.replace(/[^\d]/g, ''), 10) || 0;
    const day = parseInt(billDueDay.replace(/[^\d]/g, ''), 10) || 1;
    if (!billTitle.trim() || amt <= 0) return;
    addBill({
      title: billTitle,
      amount: amt,
      dueDay: day,
      categoryId: 'housing',
      walletId: wallets[0]?.id ?? '',
    });
    setBillTitle('');
    setBillAmount('');
    setAddBillOpen(false);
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
          <KucingOren mood="sultan" size={36} />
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
        <Pressable onPress={() => setAddGoalOpen(true)}>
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
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: fill }]} />
              </View>
              <Text style={[styles.goalPct, TabularNumStyle]}>{pct}%</Text>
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
        <Pressable onPress={() => setAddBillOpen(true)}>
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
              {isPaid ? (
                <View style={styles.paidBadge}>
                  <CheckCircle2 size={14} color={Colors.sageText} />
                  <Text style={styles.paidText}>{translate(lang, 'paid')}</Text>
                </View>
              ) : (
                <Pressable onPress={() => markBillPaid(bill.id)} style={styles.markPaidBtn}>
                  <Text style={styles.markPaidText}>{translate(lang, 'markPaid')}</Text>
                </Pressable>
              )}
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

        {!isAuthenticated ? (
          <Pressable
            onPress={() => void signInWithGoogleAccount()}
            style={[styles.submitBtn, { marginTop: 12 }]}
          >
            <Text style={styles.submitBtnText}>{translate(lang, 'authGoogleCta')}</Text>
          </Pressable>
        ) : (
          <View style={{ marginTop: 10, gap: 8 }}>
            <Pressable
              onPress={() => void loadSampleDataToCloud()}
              style={{
                backgroundColor: Colors.caramelSoft,
                borderRadius: 14,
                paddingVertical: 11,
                paddingHorizontal: 14,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.caramelDark }}>
                {translate(lang, 'loadDemoCloudCta')}
              </Text>
              <Text style={{ fontSize: 11.5, color: Colors.textSecondary, marginTop: 2 }}>
                {translate(lang, 'loadDemoCloudDesc')}
              </Text>
            </Pressable>
          </View>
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

        {/* PIN Lock Toggle */}
        <View style={[styles.settingRow, styles.settingDivider]}>
          <View style={[styles.settingLeft, { flex: 1 }]}>
            <Lock size={18} color={Colors.sageText} />
            <View style={{ flex: 1 }}>
              <Text style={styles.settingLabel}>{translate(lang, 'pinLockLabel')}</Text>
              <Text style={styles.settingDesc}>{translate(lang, 'pinLockDesc')}</Text>
            </View>
          </View>
          <Switch
            value={settings.pinEnabled}
            onValueChange={(val) => {
              if (val) onRequestPinSetup();
              else disablePin();
            }}
            trackColor={{ false: Colors.cardSoft, true: Colors.sage }}
            thumbColor={Colors.white}
          />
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
        CashMeow v1.0.1 🐾
      </Text>

      {/* Add Goal Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={addGoalOpen}
        title={translate(lang, 'addGoal')}
        onClose={() => setAddGoalOpen(false)}
      >
        <TextInput
          value={goalTitle}
          onChangeText={setGoalTitle}
          placeholder={translate(lang, 'goalTitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />
        <TextInput
          value={goalTarget}
          onChangeText={setGoalTarget}
          keyboardType="numeric"
          placeholder={translate(lang, 'goalTargetLabel')}
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, { marginTop: 10 }]}
        />
        <Pressable onPress={handleAddGoal} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'saveGoal')}</Text>
        </Pressable>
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
          style={styles.input}
        />
        <Pressable onPress={handleDeposit} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'depositCta')}</Text>
        </Pressable>
      </KeyboardModalSheet>

      {/* Add Bill Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={addBillOpen}
        title={translate(lang, 'addBill')}
        onClose={() => setAddBillOpen(false)}
      >
        <TextInput
          value={billTitle}
          onChangeText={setBillTitle}
          placeholder={translate(lang, 'billTitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />
        <TextInput
          value={billAmount}
          onChangeText={setBillAmount}
          keyboardType="numeric"
          placeholder="350000"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, { marginTop: 10 }]}
        />
        <TextInput
          value={billDueDay}
          onChangeText={setBillDueDay}
          keyboardType="numeric"
          placeholder={translate(lang, 'billDueDayLabel')}
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, { marginTop: 10 }]}
        />
        <Pressable onPress={handleAddBill} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'saveBill')}</Text>
        </Pressable>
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
});

import React, { useMemo, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bike,
  Camera,
  ChevronDown,
  ChevronUp,
  Coffee,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  Receipt,
  Shield,
  Target,
  Trash2,
  Utensils,
} from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { getWalletPalette } from '../theme/walletColors';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import {
  formatCompactIDR,
  formatIDR,
  formatRelativeDate,
  formatSignedIDR,
  getMonthKey,
} from '../utils/format';
import { CatAvatarId } from '../types/models';
import { LiquidGlass } from '../components/LiquidGlass';
import { KucingOren } from '../components/KucingOren';
import { CAT_AVATAR_OPTIONS, CatAvatarGraphic, UserAvatar } from '../components/CatAvatar';
import { CategoryIcon, WalletTypeIcon } from '../components/CategoryIcon';
import { FadeSlideIn, SpringPressable } from '../components/Motion';
import { AllTransactionsModal } from '../components/AllTransactionsModal';
import { KeyboardModalSheet } from '../components/KeyboardModalSheet';
import { getHomeOrenQuote, getReactionQuote } from '../data/orenQuotes';
import { TabKey } from '../components/FloatingTabBar';
import { pickCustomProfilePhoto } from '../utils/avatarPicker';

interface HomeScreenProps {
  onNavigate: (tab: TabKey) => void;
  onOpenQuickEntry: (preset?: { categoryId?: string; focusMagic?: boolean }) => void;
  onOpenTransfer: () => void;
  onOpenAddWallet: () => void;
}

export const HomeScreen = React.memo(function HomeScreen({
  onNavigate,
  onOpenQuickEntry,
  onOpenTransfer,
  onOpenAddWallet,
}: HomeScreenProps) {
  const {
    contentWidth,
    gutter,
    donutSize,
    quickCircleSize,
    bottomScrollPadding,
    isSmallPhone,
    scaleFont,
  } = useResponsive();

  const user = useCashMeowStore((s) => s.user);
  const isAuthenticated = useCashMeowStore((s) => s.isAuthenticated);
  const syncStatus = useCashMeowStore((s) => s.syncStatus);
  const wallets = useCashMeowStore((s) => s.wallets);
  const transactions = useCashMeowStore((s) => s.transactions);
  const categories = useCashMeowStore((s) => s.categories);
  const recurringBills = useCashMeowStore((s) => s.recurringBills);
  const settings = useCashMeowStore((s) => s.settings);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const triggerOrenNote = useCashMeowStore((s) => s.triggerOrenNote);
  const markBillPaid = useCashMeowStore((s) => s.markBillPaid);
  const updateUserProfile = useCashMeowStore((s) => s.updateUserProfile);
  const signOutAccount = useCashMeowStore((s) => s.signOutAccount);
  const syncWithBackendSummary = useCashMeowStore((s) => s.syncWithBackendSummary);

  const [activePocketIdx, setActivePocketIdx] = useState(0);
  const [expandedPocketId, setExpandedPocketId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [allTxOpen, setAllTxOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileAvatarDraft, setProfileAvatarDraft] = useState<CatAvatarId>('oren');
  const [profileCustomPhotoDraft, setProfileCustomPhotoDraft] = useState<string | undefined>(
    undefined
  );
  const [profilePhotoError, setProfilePhotoError] = useState('');

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const currentMonth = getMonthKey();

  const fullCardWidth = contentWidth - gutter * 2;
  const snapStride = fullCardWidth + 12;

  const {
    monthSpending,
    monthIncome,
    remainingBudget,
    remainingPct,
    usedPct,
    breakdown,
    latestTransactions,
  } = useMemo(() => {
    const monthlyTx = transactions.filter((t) => getMonthKey(new Date(t.date)) === currentMonth);
    const monthlyExpenses = monthlyTx.filter((t) => t.type === 'expense');
    const spend = monthlyExpenses.reduce((sum, t) => sum + t.amount, 0);
    const inc = monthlyTx.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalBudget = Math.max(1, settings.monthlyBudgetTotal);
    const used = Math.round((spend / totalBudget) * 100);
    const rem = totalBudget - spend;
    const remPct = Math.max(0, Math.min(100, Math.round((rem / totalBudget) * 100)));

    const byCat = new Map<string, number>();
    for (const tx of monthlyExpenses) {
      byCat.set(tx.categoryId, (byCat.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const sorted = Array.from(byCat.entries())
      .map(([catId, amount]) => {
        const cat = categories.find((c) => c.id === catId);
        return {
          catId,
          label: cat ? (lang === 'id' ? cat.nameId : cat.nameEn) : translate(lang, 'categoryOther'),
          color: cat?.color ?? Colors.sand,
          amount,
          pct: spend > 0 ? Math.round((amount / spend) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const top3 = sorted.slice(0, 3);
    const rest = sorted.slice(3);
    if (rest.length > 0) {
      const restAmount = rest.reduce((s, r) => s + r.amount, 0);
      top3.push({
        catId: 'other',
        label: translate(lang, 'categoryOther'),
        color: Colors.amber,
        amount: restAmount,
        pct: spend > 0 ? Math.max(1, 100 - top3.reduce((s, r) => s + r.pct, 0)) : 0,
      });
    }

    return {
      monthSpending: spend,
      monthIncome: inc,
      remainingBudget: rem,
      remainingPct: remPct,
      usedPct: used,
      breakdown: top3,
      latestTransactions: transactions.slice(0, 3),
    };
  }, [transactions, settings.monthlyBudgetTotal, currentMonth, categories, lang]);

  const homeOren = getHomeOrenQuote(usedPct, lang);
  const unpaidBill = recurringBills.find((b) => b.lastPaidMonth !== currentMonth);

  const handlePokeCat = () => {
    const poke = getReactionQuote('poke', lang);
    triggerOrenNote(poke.text, poke.mood);
  };

  const openProfileModal = () => {
    setProfileNameInput(user?.name ?? '');
    setProfileAvatarDraft(user?.avatarId ?? 'oren');
    setProfileCustomPhotoDraft(user?.customAvatarData);
    setProfilePhotoError('');
    setProfileOpen(true);
  };

  const handlePickCustomPhoto = async () => {
    setProfilePhotoError('');
    const res = await pickCustomProfilePhoto();
    if (res.cancelled) return;
    if (!res.ok || !res.dataUri) {
      setProfilePhotoError(translate(lang, 'profilePhotoError'));
      return;
    }
    setProfileCustomPhotoDraft(res.dataUri);
  };

  const handleSaveProfile = () => {
    const clean = profileNameInput.trim();
    if (!clean) return;
    void updateUserProfile({
      name: clean,
      avatarId: profileAvatarDraft,
      customAvatarData: profileCustomPhotoDraft ?? null,
    });
    setProfileOpen(false);
    triggerOrenNote(translate(lang, 'profileSavedNote'), 'wink');
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void syncWithBackendSummary().finally(() => {
      setTimeout(() => {
        setRefreshing(false);
        triggerOrenNote(translate(lang, 'refreshedNote'), 'wink');
      }, 360);
    });
  };

  const handlePocketScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / Math.max(1, snapStride));
    if (idx !== activePocketIdx && idx >= 0 && idx < wallets.length) {
      setActivePocketIdx(idx);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={{
        paddingHorizontal: gutter,
        paddingTop: 10,
        paddingBottom: bottomScrollPadding,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={Colors.caramel}
          colors={[Colors.caramel]}
        />
      }
    >
      {/* Top Header */}
      <FadeSlideIn delay={0} offsetY={10}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.helloLabel, { fontSize: scaleFont(13) }]}>
              {translate(lang, 'hello')}
            </Text>
            <Text style={[styles.userName, { fontSize: scaleFont(25) }]} numberOfLines={1}>
              {user?.name ?? 'User'}!
            </Text>
          </View>
          <View style={styles.headerActions}>
            <SpringPressable onPress={onOpenAddWallet} accessibilityLabel="Add pocket">
              <LiquidGlass radius={Radii.pill} variant="caramel" contentStyle={styles.addHeaderPill}>
                <Plus size={14} color={Colors.caramelDark} strokeWidth={2.6} />
                <Text style={styles.addHeaderPillText}>{translate(lang, 'add')}</Text>
              </LiquidGlass>
            </SpringPressable>
            <SpringPressable onPress={() => onNavigate('target')} accessibilityLabel="Reminders">
              <LiquidGlass radius={21} variant="orb" contentStyle={styles.glassIconBtn}>
                <Bell size={17} color={Colors.textPrimary} />
                {unpaidBill && <View style={styles.notifDot} />}
              </LiquidGlass>
            </SpringPressable>
            <SpringPressable onPress={openProfileModal} accessibilityLabel="User Profile">
              <View style={styles.avatarRing}>
                <UserAvatar
                  avatarId={user?.avatarId}
                  customPhotoUri={user?.customAvatarData}
                  mood={homeOren.mood}
                  size={38}
                />
              </View>
            </SpringPressable>
          </View>
        </View>

        {isAuthenticated && (
          <Pressable
            onPress={openProfileModal}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: Colors.sageSoft,
              borderRadius: Radii.pill,
              paddingVertical: 6,
              paddingHorizontal: 12,
              marginBottom: 12,
            }}
          >
            <Text
              style={{ fontSize: 11.5, fontWeight: '700', color: Colors.sageText, flex: 1 }}
              numberOfLines={1}
            >
              ● {user?.email || user?.name}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '800', color: Colors.sageText }}>
              {syncStatus === 'syncing'
                ? translate(lang, 'syncStatusSyncing')
                : translate(lang, 'syncStatusSynced')}
            </Text>
          </Pressable>
        )}
      </FadeSlideIn>

      {/* Full-Width 1-Pocket-Per-Card Carousel (Inspired by Main Pocket reference) */}
      <FadeSlideIn delay={50} offsetY={12}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
            {translate(lang, 'yourWallets')}
          </Text>
          <Text style={styles.pocketCountPill}>
            {translate(lang, 'pocketsCount', { count: wallets.length })}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={snapStride}
          decelerationRate="fast"
          onMomentumScrollEnd={handlePocketScroll}
          onScrollEndDrag={handlePocketScroll}
          contentContainerStyle={{ gap: 12, paddingVertical: 2 }}
        >
          {wallets.map((wallet) => {
            const isExpanded = expandedPocketId === wallet.id;
            const pocketTx = transactions
              .filter((t) => t.walletId === wallet.id || t.toWalletId === wallet.id)
              .slice(0, 3);

            const palette = getWalletPalette(wallet.accent);
            const accentColor = palette.main;
            const accentBg = palette.soft;

            const typeLabel = translate(
              lang,
              wallet.type === 'bank'
                ? 'typeBank'
                : wallet.type === 'ewallet'
                ? 'typeEwallet'
                : 'typeCash'
            );
            const cleanSub =
              wallet.subtitle.toLowerCase() === typeLabel.toLowerCase()
                ? typeLabel
                : `${wallet.subtitle}`;

            return (
              <View
                key={wallet.id}
                style={[styles.pocketCard, { width: fullCardWidth, borderTopColor: accentColor }]}
              >
                {/* Top Pocket Row: Icon + Name/Sub on left, Bold Balance + Eye on right */}
                <View style={styles.pocketTopRow}>
                  <View style={styles.pocketIdentity}>
                    <View
                      style={[
                        styles.pocketBadgeIcon,
                        { backgroundColor: accentBg, borderColor: accentColor },
                      ]}
                    >
                      <WalletTypeIcon type={wallet.type} color={accentColor} size={22} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pocketName} numberOfLines={1}>
                        {wallet.name}
                      </Text>
                      <Text style={styles.pocketSub} numberOfLines={1}>
                        {cleanSub}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.pocketBalRight}>
                    <Text
                      style={[
                        styles.pocketBalText,
                        TabularNumStyle,
                        { fontSize: scaleFont(19) },
                      ]}
                      numberOfLines={1}
                    >
                      {formatIDR(wallet.balance, hidden)}
                    </Text>
                    <Pressable
                      onPress={toggleHideBalance}
                      hitSlop={10}
                      style={styles.pocketEyeBtn}
                      accessibilityLabel="Toggle balance visibility"
                    >
                      {hidden ? (
                        <EyeOff size={18} color={Colors.textPrimary} />
                      ) : (
                        <Eye size={18} color={Colors.textPrimary} />
                      )}
                    </Pressable>
                  </View>
                </View>

                {/* Full-Width Expandable "Recent Activity ⌄" Button */}
                <SpringPressable
                  scaleTo={0.98}
                  onPress={() =>
                    setExpandedPocketId((prev) => (prev === wallet.id ? null : wallet.id))
                  }
                  style={[
                    styles.recentActivityBtn,
                    isExpanded && { backgroundColor: Colors.cardSoft, borderColor: accentColor },
                  ]}
                >
                  <Text style={styles.recentActivityText}>
                    {translate(lang, isExpanded ? 'hideActivity' : 'recentActivity')}
                  </Text>
                  {isExpanded ? (
                    <ChevronUp size={16} color={Colors.textSecondary} />
                  ) : (
                    <ChevronDown size={16} color={Colors.textSecondary} />
                  )}
                </SpringPressable>

                {/* Expanded Pocket Transactions */}
                {isExpanded && (
                  <View style={styles.pocketActivityList}>
                    {pocketTx.length === 0 ? (
                      <Text style={styles.pocketEmptyText}>
                        {translate(lang, 'noPocketActivity')}
                      </Text>
                    ) : (
                      pocketTx.map((tx, idx) => {
                        const cat = categories.find((c) => c.id === tx.categoryId);
                        const amtColor =
                          tx.type === 'income'
                            ? Colors.sageText
                            : tx.type === 'expense'
                            ? Colors.roseText
                            : Colors.textSecondary;
                        return (
                          <View
                            key={tx.id}
                            style={[styles.pocketTxRow, idx > 0 && styles.pocketTxDivider]}
                          >
                            <View
                              style={[
                                styles.pocketTxDot,
                                { backgroundColor: cat?.color ?? accentColor },
                              ]}
                            />
                            <Text style={styles.pocketTxTitle} numberOfLines={1}>
                              {tx.title}
                            </Text>
                            <Text style={[styles.pocketTxAmt, TabularNumStyle, { color: amtColor }]}>
                              {formatSignedIDR(tx.amount, tx.type, hidden)}
                            </Text>
                          </View>
                        );
                      })
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>

        {/* Page Indicator Dots (like reference) */}
        <View style={styles.dotsRow}>
          {wallets.map((w, idx) => {
            const active = idx === activePocketIdx;
            return (
              <View
                key={w.id}
                style={[styles.pageDot, active && styles.pageDotActive]}
              />
            );
          })}
        </View>
      </FadeSlideIn>

      {/* Quick Navigation Strip: Transfer, Tagihan, Target, Laporan (Easy Reach!) */}
      <FadeSlideIn delay={70} offsetY={10}>
        <LiquidGlass
          radius={Radii.lg}
          variant="card"
          style={{ marginTop: 2, marginBottom: 14 }}
          contentStyle={styles.shortcutStrip}
        >
          <ShortcutMini
            icon={<ArrowLeftRight size={18} color={Colors.caramelDark} />}
            label={translate(lang, 'shortcutTransfer')}
            onPress={onOpenTransfer}
          />
          <ShortcutMini
            icon={<Receipt size={18} color={Colors.caramelDark} />}
            label={translate(lang, 'shortcutBills')}
            onPress={() => onNavigate('target')}
          />
          <ShortcutMini
            icon={<Target size={18} color={Colors.sageText} />}
            label={translate(lang, 'shortcutGoals')}
            onPress={() => onNavigate('target')}
          />
          <ShortcutMini
            icon={<BarChart3 size={18} color={Colors.sky} />}
            label={translate(lang, 'shortcutReport')}
            onPress={() => onNavigate('analytics')}
          />
        </LiquidGlass>
      </FadeSlideIn>

      {/* Cashflow Pulse Strip: Pemasukan vs Pengeluaran */}
      <FadeSlideIn delay={95} offsetY={12}>
        <View style={styles.pulseRow}>
          <SpringPressable
            onPress={() => onNavigate('analytics')}
            containerStyle={{ flex: 1 }}
            style={[styles.pulseCard, { backgroundColor: Colors.sageSoft, borderColor: '#B3E5CE' }]}
          >
            <View style={[styles.pulseIconWrap, { backgroundColor: Colors.sage }]}>
              <ArrowDownLeft size={15} color={Colors.white} strokeWidth={2.6} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pulseLabel, { color: Colors.sageText }]}>
                {translate(lang, 'cashflowIn')}
              </Text>
              <Text
                style={[styles.pulseVal, TabularNumStyle, { color: Colors.sageText }]}
                numberOfLines={1}
              >
                +{formatCompactIDR(monthIncome, lang, hidden)}
              </Text>
            </View>
          </SpringPressable>

          <SpringPressable
            onPress={() => onNavigate('analytics')}
            containerStyle={{ flex: 1 }}
            style={[styles.pulseCard, { backgroundColor: Colors.roseSoft, borderColor: '#F7C2C2' }]}
          >
            <View style={[styles.pulseIconWrap, { backgroundColor: Colors.rose }]}>
              <ArrowUpRight size={15} color={Colors.white} strokeWidth={2.6} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pulseLabel, { color: Colors.roseText }]}>
                {translate(lang, 'cashflowOut')}
              </Text>
              <Text
                style={[styles.pulseVal, TabularNumStyle, { color: Colors.roseText }]}
                numberOfLines={1}
              >
                -{formatCompactIDR(monthSpending, lang, hidden)}
              </Text>
            </View>
          </SpringPressable>
        </View>
      </FadeSlideIn>

      {/* Monthly Budget Left Card + Kucing Oren */}
      <FadeSlideIn delay={135} offsetY={12}>
        <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.glassCardPad}>
          <View style={styles.budgetTopRow}>
            <Text style={[styles.cardTitle, { fontSize: scaleFont(15) }]}>
              {translate(lang, 'monthlyBudgetLeft')}
            </Text>
            <View
              style={[
                styles.budgetPctBadge,
                {
                  backgroundColor:
                    usedPct >= 90
                      ? Colors.roseSoft
                      : usedPct >= 70
                      ? Colors.amberSoft
                      : Colors.sageSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.budgetPct,
                  TabularNumStyle,
                  {
                    color:
                      usedPct >= 90
                        ? Colors.roseText
                        : usedPct >= 70
                        ? Colors.caramelText
                        : Colors.sageText,
                  },
                ]}
              >
                {remainingPct}%
              </Text>
            </View>
          </View>
          <Text style={styles.budgetSub}>
            {remainingBudget >= 0
              ? translate(lang, 'leftOf', {
                  left: formatIDR(remainingBudget, hidden),
                  total: formatIDR(settings.monthlyBudgetTotal, hidden),
                })
              : translate(lang, 'overBudgetBy', {
                  over: formatIDR(Math.abs(remainingBudget), hidden),
                  total: formatIDR(settings.monthlyBudgetTotal, hidden),
                })}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(4, Math.min(100, remainingPct))}%`,
                  backgroundColor:
                    usedPct >= 90
                      ? Colors.rose
                      : usedPct >= 70
                      ? Colors.amber
                      : Colors.sage,
                },
              ]}
            />
          </View>

          <SpringPressable onPress={handlePokeCat} scaleTo={0.98} style={styles.catInlineStrip}>
            <KucingOren mood={homeOren.mood} size={34} />
            <Text style={styles.catInlineText} numberOfLines={2}>
              {homeOren.text}
            </Text>
          </SpringPressable>
        </LiquidGlass>
      </FadeSlideIn>

      {/* Upcoming Recurring Bill Banner */}
      {unpaidBill && (
        <FadeSlideIn delay={170} offsetY={12}>
          <LiquidGlass
            radius={20}
            variant="caramel"
            style={{ marginTop: 12 }}
            contentStyle={styles.billBanner}
          >
            <View style={styles.billLeft}>
              <View style={styles.billIconWrap}>
                <Receipt size={16} color={Colors.caramelDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.billTitle} numberOfLines={1}>
                  {unpaidBill.title} • {translate(lang, 'dueDay', { day: unpaidBill.dueDay })}
                </Text>
                <Text style={[styles.billAmount, TabularNumStyle]}>
                  {formatIDR(unpaidBill.amount, hidden)}
                </Text>
              </View>
            </View>
            <SpringPressable onPress={() => markBillPaid(unpaidBill.id)} style={styles.payNowBtn}>
              <Text style={styles.payNowText}>{translate(lang, 'payNow')}</Text>
            </SpringPressable>
          </LiquidGlass>
        </FadeSlideIn>
      )}

      {/* Quick Record Row — Bolder Cartoon-Cozy Orbs */}
      <FadeSlideIn delay={200} offsetY={12}>
        <Text
          style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 18, marginBottom: 12 }]}
        >
          {translate(lang, 'quickRecord')}
        </Text>
        <View style={styles.quickRow}>
          <QuickCircle
            size={quickCircleSize}
            label={translate(lang, 'quickNew')}
            bg={Colors.caramelSoft}
            border={Colors.caramel}
            icon={<Plus size={isSmallPhone ? 19 : 21} color={Colors.caramelDark} strokeWidth={2.6} />}
            onPress={() => onOpenQuickEntry()}
          />
          <QuickCircle
            size={quickCircleSize}
            label={translate(lang, 'quickCoffee')}
            bg={Colors.amberSoft}
            border={Colors.amber}
            icon={<Coffee size={isSmallPhone ? 19 : 21} color={Colors.caramelDark} strokeWidth={2.3} />}
            onPress={() => onOpenQuickEntry({ categoryId: 'coffee' })}
          />
          <QuickCircle
            size={quickCircleSize}
            label={translate(lang, 'quickFood')}
            bg={Colors.sageSoft}
            border={Colors.sage}
            icon={<Utensils size={isSmallPhone ? 19 : 21} color={Colors.sageText} strokeWidth={2.3} />}
            onPress={() => onOpenQuickEntry({ categoryId: 'food' })}
          />
          <QuickCircle
            size={quickCircleSize}
            label={translate(lang, 'quickRide')}
            bg={Colors.roseSoft}
            border={Colors.rose}
            icon={<Bike size={isSmallPhone ? 19 : 21} color={Colors.roseText} strokeWidth={2.3} />}
            onPress={() => onOpenQuickEntry({ categoryId: 'transport' })}
          />
        </View>
      </FadeSlideIn>

      {/* Spending Summary Donut Card */}
      <FadeSlideIn delay={235} offsetY={12}>
        <LiquidGlass
          radius={Radii.lg}
          variant="card"
          style={{ marginTop: 18 }}
          contentStyle={styles.glassCardPad}
        >
          <View style={styles.summaryHeader}>
            <Text style={[styles.cardTitle, { fontSize: scaleFont(15) }]}>
              {translate(lang, 'spendingSummary')}
            </Text>
            <Text style={styles.summarySub}>
              {formatIDR(monthSpending, hidden)} • {translate(lang, 'thisMonth')}
            </Text>
          </View>

          {breakdown.length === 0 ? (
            <Text style={styles.emptyText}>{translate(lang, 'noSpendingYet')}</Text>
          ) : (
            <View style={[styles.donutRow, { gap: isSmallPhone ? 12 : 16 }]}>
              <DonutChart
                size={donutSize}
                segments={breakdown.map((b) => ({ color: b.color, pct: b.pct }))}
                centerLabel={formatCompactIDR(monthSpending, lang, hidden)}
                centerSub={translate(lang, 'thisMonth')}
              />
              <View style={styles.legendCol}>
                {breakdown.map((item) => (
                  <View key={item.catId} style={styles.legendRow}>
                    <View style={styles.legendLeft}>
                      <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                      <Text
                        style={[styles.legendLabel, { fontSize: scaleFont(13) }]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </View>
                    <Text style={[styles.legendPct, TabularNumStyle]}>{item.pct}%</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </LiquidGlass>
      </FadeSlideIn>

      {/* Latest Transactions Directly on Home (Fills bottom space cleanly!) */}
      <FadeSlideIn delay={265} offsetY={12}>
        <View style={[styles.sectionHeader, { marginTop: 18 }]}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
            {translate(lang, 'recentTransactions')}
          </Text>
          <Pressable onPress={() => setAllTxOpen(true)} hitSlop={8}>
            <Text style={styles.seeAllLink}>{translate(lang, 'seeAll')}</Text>
          </Pressable>
        </View>

        <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.homeTxCard}>
          {latestTransactions.length === 0 ? (
            <Text style={styles.emptyText}>{translate(lang, 'noTransactions')}</Text>
          ) : (
            latestTransactions.map((tx, idx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              const wallet = wallets.find((w) => w.id === tx.walletId);
              const amtColor =
                tx.type === 'income'
                  ? Colors.sageText
                  : tx.type === 'expense'
                  ? Colors.roseText
                  : Colors.textSecondary;
              return (
                <View key={tx.id} style={[styles.homeTxRow, idx > 0 && styles.homeTxDivider]}>
                  <View
                    style={[
                      styles.homeTxIcon,
                      { backgroundColor: cat?.softBg ?? Colors.cardSoft },
                    ]}
                  >
                    <CategoryIcon
                      icon={tx.type === 'transfer' ? 'transfer' : cat?.icon}
                      color={cat?.color ?? Colors.caramelText}
                      size={16}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.homeTxTitle} numberOfLines={1}>
                      {tx.title}
                    </Text>
                    <Text style={styles.homeTxMeta} numberOfLines={1}>
                      {formatRelativeDate(tx.date, lang)} • {wallet?.name ?? ''}
                    </Text>
                  </View>
                  <Text style={[styles.homeTxAmt, TabularNumStyle, { color: amtColor }]}>
                    {formatSignedIDR(tx.amount, tx.type, hidden)}
                  </Text>
                </View>
              );
            })
          )}
        </LiquidGlass>
      </FadeSlideIn>

      <AllTransactionsModal visible={allTxOpen} onClose={() => setAllTxOpen(false)} />

      {/* User Profile Sheet (tapped from top-right avatar) */}
      <KeyboardModalSheet
        visible={profileOpen}
        title={translate(lang, 'profileTitle')}
        onClose={() => setProfileOpen(false)}
      >
        <View style={styles.profileHeaderCard}>
          <Pressable
            onPress={() => void handlePickCustomPhoto()}
            style={styles.profileAvatarBig}
            accessibilityLabel="Upload custom profile photo"
          >
            <UserAvatar
              avatarId={profileAvatarDraft}
              customPhotoUri={profileCustomPhotoDraft}
              mood={homeOren.mood}
              size={56}
            />
            <View style={styles.profileCameraBadge}>
              <Camera size={12} color={Colors.white} />
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileNameBig} numberOfLines={1}>
              {profileNameInput.trim() || user?.name || 'User'}
            </Text>
            {!!user?.email && (
              <Text style={styles.profileEmail} numberOfLines={1}>
                {user.email}
              </Text>
            )}
            <View style={styles.profileSyncRow}>
              <View
                style={[
                  styles.profileSyncDot,
                  {
                    backgroundColor:
                      syncStatus === 'synced'
                        ? Colors.sage
                        : syncStatus === 'syncing'
                        ? Colors.amber
                        : Colors.caramel,
                  },
                ]}
              />
              <Text style={styles.profileSyncText}>
                {syncStatus === 'synced'
                  ? translate(lang, 'syncStatusSynced')
                  : syncStatus === 'syncing'
                  ? translate(lang, 'syncStatusSyncing')
                  : translate(lang, 'syncStatusOffline')}
              </Text>
            </View>
          </View>
        </View>

        {/* Custom Photo Upload / Remove Controls */}
        <View style={styles.photoActionRow}>
          <SpringPressable
            onPress={() => void handlePickCustomPhoto()}
            containerStyle={{ flex: 1 }}
            style={styles.photoUploadBtn}
          >
            <Camera size={15} color={Colors.caramelDark} />
            <Text style={styles.photoUploadText}>{translate(lang, 'profileUploadPhoto')}</Text>
          </SpringPressable>
          {!!profileCustomPhotoDraft && (
            <SpringPressable
              onPress={() => setProfileCustomPhotoDraft(undefined)}
              style={styles.photoRemoveBtn}
              accessibilityLabel={translate(lang, 'profileRemovePhoto')}
            >
              <Trash2 size={15} color={Colors.roseText} />
            </SpringPressable>
          )}
        </View>
        {!!profilePhotoError && <Text style={styles.photoErrText}>{profilePhotoError}</Text>}

        {/* 11 Cat Avatar Variations Picker */}
        <Text style={styles.profileFieldLabel}>{translate(lang, 'profileChooseAvatar')}</Text>
        <View style={styles.avatarGrid}>
          {CAT_AVATAR_OPTIONS.map((opt) => {
            const active = !profileCustomPhotoDraft && profileAvatarDraft === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => {
                  setProfileCustomPhotoDraft(undefined);
                  setProfileAvatarDraft(opt.id);
                }}
                style={[
                  styles.avatarTile,
                  { backgroundColor: opt.bg, borderColor: active ? opt.border : 'transparent' },
                  active && styles.avatarTileActive,
                ]}
              >
                <CatAvatarGraphic avatarId={opt.id} mood={homeOren.mood} size={40} />
                <Text
                  style={[styles.avatarTileLabel, active && { color: Colors.textPrimary, fontWeight: '800' }]}
                  numberOfLines={1}
                >
                  {lang === 'id' ? opt.labelId : opt.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.profileFieldLabel, { marginTop: 12 }]}>
          {translate(lang, 'profileNameLabel')}
        </Text>
        <TextInput
          value={profileNameInput}
          onChangeText={setProfileNameInput}
          placeholder={translate(lang, 'profileNamePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.profileInput}
        />

        <SpringPressable onPress={handleSaveProfile} style={styles.profileSaveBtn}>
          <Text style={styles.profileSaveText}>{translate(lang, 'profileSaveCta')}</Text>
        </SpringPressable>

        <SpringPressable
          onPress={() => {
            setProfileOpen(false);
            onNavigate('target');
          }}
          style={styles.profileActionBtn}
        >
          <Shield size={16} color={Colors.sageText} />
          <Text style={styles.profileActionText}>{translate(lang, 'profileSecurityBtn')}</Text>
        </SpringPressable>

        {isAuthenticated && (
          <SpringPressable
            onPress={() => {
              setProfileOpen(false);
              void signOutAccount();
            }}
            style={styles.profileSignOutBtn}
          >
            <LogOut size={16} color={Colors.roseText} />
            <Text style={styles.profileSignOutText}>{translate(lang, 'signOutGoogle')}</Text>
          </SpringPressable>
        )}
      </KeyboardModalSheet>
    </ScrollView>
  );
});

function QuickCircle({
  size,
  label,
  bg,
  border,
  icon,
  onPress,
}: {
  size: number;
  label: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <SpringPressable
      onPress={onPress}
      scaleTo={0.91}
      containerStyle={{ flex: 1 }}
      style={styles.quickItem}
    >
      <View
        style={[
          styles.quickCircle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bg,
            borderColor: border,
          },
        ]}
      >
        {icon}
      </View>
      <Text style={styles.quickLabel} numberOfLines={1}>
        {label}
      </Text>
    </SpringPressable>
  );
}

function ShortcutMini({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <SpringPressable
      onPress={onPress}
      scaleTo={0.94}
      containerStyle={{ flex: 1 }}
      style={styles.shortcutMiniItem}
    >
      {icon}
      <Text style={styles.shortcutMiniLabel} numberOfLines={1}>
        {label}
      </Text>
    </SpringPressable>
  );
}

function DonutChart({
  size,
  segments,
  centerLabel,
  centerSub,
}: {
  size: number;
  segments: { color: string; pct: number }[];
  centerLabel: string;
  centerSub: string;
}) {
  const strokeWidth = Math.round(size * 0.155);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(120, 104, 93, 0.14)"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {segments.map((seg, i) => {
            const dash = Math.max(0, (seg.pct / 100) * circumference - 3);
            const offset = -((cumulative / 100) * circumference);
            cumulative += seg.pct;
            return (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
                fill="none"
              />
            );
          })}
        </G>
      </Svg>
      <View style={styles.donutCenter} pointerEvents="none">
        <Text
          style={[styles.donutCenterValue, TabularNumStyle]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {centerLabel}
        </Text>
        <Text style={styles.donutCenterSub}>{centerSub}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  helloLabel: {
    color: Colors.textMuted,
    fontWeight: '700',
  },
  userName: {
    fontWeight: '900',
    color: Colors.textPrimary,
    marginTop: 1,
    letterSpacing: -0.4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addHeaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  addHeaderPillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.caramelDark,
  },
  glassIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.rose,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  avatarRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.caramelSoft,
    borderWidth: 2,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  pocketCountPill: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.caramelText,
    backgroundColor: Colors.caramelSoft,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radii.pill,
  },
  pocketCard: {
    backgroundColor: Colors.cardSolid,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    borderTopWidth: 4,
    padding: 16,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  pocketTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  pocketIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  pocketBadgeIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pocketName: {
    fontSize: 16.5,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  pocketSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  pocketBalRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pocketBalText: {
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  pocketEyeBtn: {
    padding: 4,
  },
  recentActivityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    backgroundColor: '#FFFBF5',
    paddingVertical: 10,
  },
  recentActivityText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  pocketActivityList: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    gap: 8,
  },
  pocketTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  pocketTxDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 8,
  },
  pocketTxDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pocketTxTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  pocketTxAmt: {
    fontSize: 13,
    fontWeight: '800',
  },
  pocketEmptyText: {
    fontSize: 12.5,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 10,
    marginBottom: 14,
  },
  pageDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DFCDBA',
  },
  pageDotActive: {
    width: 22,
    backgroundColor: Colors.caramel,
  },
  pulseRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  pulseCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  pulseIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  pulseVal: {
    fontSize: 14.5,
    fontWeight: '900',
    marginTop: 1,
  },
  glassCardPad: {
    padding: 16,
  },
  budgetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  budgetPctBadge: {
    borderRadius: Radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  budgetPct: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  budgetSub: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 11,
  },
  progressTrack: {
    height: 11,
    borderRadius: 6,
    backgroundColor: '#EFE4D6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  catInlineStrip: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    borderRadius: 15,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  catInlineText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  billBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 13,
    gap: 10,
  },
  billLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  billIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  billAmount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '700',
    marginTop: 1,
  },
  payNowBtn: {
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  payNowText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  quickItem: {
    alignItems: 'center',
    gap: 7,
  },
  quickCircle: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  summaryHeader: {
    marginBottom: 14,
  },
  summarySub: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 14,
  },
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  donutCenterValue: {
    fontSize: 12.5,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  donutCenterSub: {
    fontSize: 9.5,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  legendCol: {
    flex: 1,
    gap: 9,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    color: Colors.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  legendPct: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  seeAllLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.caramelText,
  },
  homeTxCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  homeTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  homeTxDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  homeTxIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeTxTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  homeTxMeta: {
    fontSize: 11.5,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  homeTxAmt: {
    fontSize: 13,
    fontWeight: '900',
  },
  shortcutStrip: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 6,
    justifyContent: 'space-around',
  },
  shortcutMiniItem: {
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  shortcutMiniLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.2,
    borderColor: Colors.cardBorder,
    borderRadius: 18,
    padding: 13,
    marginBottom: 14,
  },
  profileAvatarBig: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.caramelSoft,
    borderWidth: 2,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileNameBig: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  profileEmail: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  profileSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  profileSyncDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  profileSyncText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.sageText,
  },
  profileFieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  profileInput: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  profileSaveBtn: {
    marginTop: 14,
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  profileSaveText: {
    color: Colors.white,
    fontSize: 14.5,
    fontWeight: '800',
  },
  profileActionBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.sageSoft,
    borderWidth: 1.2,
    borderColor: '#B3E5CE',
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  profileActionText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.sageText,
  },
  profileSignOutBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.roseSoft,
    borderWidth: 1.2,
    borderColor: '#F7C2C2',
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  profileSignOutText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.roseText,
  },
  profileCameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.caramel,
    borderWidth: 2,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  photoUploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.caramelSoft,
    borderWidth: 1.2,
    borderColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  photoUploadText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.caramelDark,
  },
  photoRemoveBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.roseSoft,
    borderWidth: 1.2,
    borderColor: '#F7C2C2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoErrText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.roseText,
    marginBottom: 8,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  avatarTile: {
    width: '23%',
    minWidth: 74,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 2,
    gap: 4,
  },
  avatarTileActive: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarTileLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G } from 'react-native-svg';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Bike,
  Coffee,
  CreditCard,
  Eye,
  EyeOff,
  Plus,
  Receipt,
  Target,
  Utensils,
} from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatCompactIDR, formatIDR, getMonthKey } from '../utils/format';
import { LiquidGlass } from '../components/LiquidGlass';
import { KucingOren, PawWatermark } from '../components/KucingOren';
import { getHomeOrenQuote, getReactionQuote } from '../data/orenQuotes';
import { TabKey } from '../components/FloatingTabBar';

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
    gutter,
    walletCardWidth,
    walletCardHeight,
    donutSize,
    quickCircleSize,
    bottomScrollPadding,
    isSmallPhone,
    scaleFont,
  } = useResponsive();

  const user = useCashMeowStore((s) => s.user);
  const wallets = useCashMeowStore((s) => s.wallets);
  const transactions = useCashMeowStore((s) => s.transactions);
  const categories = useCashMeowStore((s) => s.categories);
  const recurringBills = useCashMeowStore((s) => s.recurringBills);
  const settings = useCashMeowStore((s) => s.settings);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const triggerOrenNote = useCashMeowStore((s) => s.triggerOrenNote);
  const markBillPaid = useCashMeowStore((s) => s.markBillPaid);

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const currentMonth = getMonthKey();

  const { monthSpending, remainingBudget, remainingPct, usedPct, breakdown } = useMemo(() => {
    const monthlyExpenses = transactions.filter(
      (t) => t.type === 'expense' && getMonthKey(new Date(t.date)) === currentMonth
    );
    const spend = monthlyExpenses.reduce((sum, t) => sum + t.amount, 0);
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
        color: Colors.sand,
        amount: restAmount,
        pct: spend > 0 ? Math.max(1, 100 - top3.reduce((s, r) => s + r.pct, 0)) : 0,
      });
    }

    return {
      monthSpending: spend,
      remainingBudget: rem,
      remainingPct: remPct,
      usedPct: used,
      breakdown: top3,
    };
  }, [transactions, settings.monthlyBudgetTotal, currentMonth, categories, lang]);

  const homeOren = getHomeOrenQuote(usedPct, lang);
  const unpaidBill = recurringBills.find((b) => b.lastPaidMonth !== currentMonth);

  const handlePokeCat = () => {
    const poke = getReactionQuote('poke', lang);
    triggerOrenNote(poke.text, poke.mood);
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
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[styles.helloLabel, { fontSize: scaleFont(13) }]}>
            {translate(lang, 'hello')}
          </Text>
          <Text style={[styles.userName, { fontSize: scaleFont(24) }]} numberOfLines={1}>
            {user?.name ?? 'Raka'}!
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={toggleHideBalance} accessibilityLabel="Toggle balance visibility">
            <LiquidGlass radius={21} variant="orb" contentStyle={styles.glassIconBtn}>
              {hidden ? (
                <EyeOff size={17} color={Colors.textPrimary} />
              ) : (
                <Eye size={17} color={Colors.textPrimary} />
              )}
            </LiquidGlass>
          </Pressable>
          <Pressable onPress={() => onNavigate('target')} accessibilityLabel="Reminders">
            <LiquidGlass radius={21} variant="orb" contentStyle={styles.glassIconBtn}>
              <Bell size={17} color={Colors.textPrimary} />
              {unpaidBill && <View style={styles.notifDot} />}
            </LiquidGlass>
          </Pressable>
          <Pressable onPress={handlePokeCat} accessibilityLabel="Kucing Oren">
            <LiquidGlass radius={22} variant="caramel" contentStyle={styles.avatarRing}>
              <KucingOren mood={homeOren.mood} size={36} />
            </LiquidGlass>
          </Pressable>
        </View>
      </View>

      {/* Wallets Section + Adaptive Horizontal Carousel */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(16.5) }]}>
          {translate(lang, 'yourWallets')}
        </Text>
        <Pressable onPress={onOpenAddWallet}>
          <LiquidGlass radius={Radii.pill} variant="orb" contentStyle={styles.addPill}>
            <Plus size={14} color={Colors.textPrimary} />
            <Text style={styles.addPillText}>{translate(lang, 'add')}</Text>
          </LiquidGlass>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.walletCarousel}
      >
        {wallets.map((wallet) => {
          const gradientColors: readonly [string, string] =
            wallet.accent === 'caramel'
              ? ['#E2A572', '#C57441']
              : wallet.accent === 'sage'
              ? ['#8BC2A8', '#68A286']
              : wallet.accent === 'rose'
              ? ['#E6A69D', '#CF8075']
              : ['#F1D6BA', '#DFB68E'];
          const isDarkText = wallet.accent === 'sand';
          const textColor = isDarkText ? Colors.textPrimary : Colors.white;
          const subColor = isDarkText ? Colors.textSecondary : 'rgba(255,255,255,0.88)';

          return (
            <Pressable
              key={wallet.id}
              onPress={() => onNavigate('wallets')}
              style={({ pressed }) => [
                styles.walletCardOuter,
                { width: walletCardWidth },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.walletCard, { height: walletCardHeight }]}
              >
                {/* Glassy top highlight sheen on wallet card */}
                <LinearGradient
                  colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.5, y: 0.65 }}
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                />

                {/* Paw watermarks */}
                <View style={styles.pawTopRight} pointerEvents="none">
                  <PawWatermark
                    size={34}
                    color={isDarkText ? 'rgba(58,50,44,0.08)' : 'rgba(255,255,255,0.20)'}
                  />
                </View>
                <View style={styles.pawMidRight} pointerEvents="none">
                  <PawWatermark
                    size={24}
                    color={isDarkText ? 'rgba(58,50,44,0.07)' : 'rgba(255,255,255,0.14)'}
                  />
                </View>

                <View style={styles.walletTopRow}>
                  <View
                    style={[
                      styles.walletNameBadge,
                      {
                        backgroundColor: isDarkText
                          ? 'rgba(255,255,255,0.58)'
                          : 'rgba(255,255,255,0.24)',
                      },
                    ]}
                  >
                    <Text style={[styles.walletNameText, { color: textColor }]} numberOfLines={1}>
                      {wallet.name} {wallet.subtitle}
                    </Text>
                  </View>
                </View>

                <View style={styles.walletBottomRow}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text
                      style={[
                        styles.walletBalance,
                        TabularNumStyle,
                        { color: textColor, fontSize: scaleFont(22) },
                      ]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {formatIDR(wallet.balance, hidden)}
                    </Text>
                    <Text style={[styles.walletSubLabel, { color: subColor }]}>
                      {wallet.isPrimary ? translate(lang, 'primaryBalance') : wallet.subtitle}
                    </Text>
                  </View>
                  <CreditCard size={22} color={subColor} />
                </View>
              </LinearGradient>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Monthly Budget Left — Liquid Glass Card */}
      <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.glassCardPad}>
        <View style={styles.budgetTopRow}>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(15) }]}>
            {translate(lang, 'monthlyBudgetLeft')}
          </Text>
          <Text
            style={[
              styles.budgetPct,
              TabularNumStyle,
              usedPct >= 90 && { color: Colors.roseText },
            ]}
          >
            {remainingPct}%
          </Text>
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
                    : Colors.caramel,
              },
            ]}
          />
        </View>

        {/* Interactive Kucing Oren status strip */}
        <Pressable onPress={handlePokeCat} style={styles.catInlineStrip}>
          <KucingOren mood={homeOren.mood} size={32} />
          <Text style={styles.catInlineText} numberOfLines={2}>
            {homeOren.text}
          </Text>
        </Pressable>
      </LiquidGlass>

      {/* Upcoming Recurring Bill Banner (Liquid Glass Caramel Tint) */}
      {unpaidBill && (
        <LiquidGlass
          radius={20}
          variant="caramel"
          style={{ marginTop: 12 }}
          contentStyle={styles.billBanner}
        >
          <View style={styles.billLeft}>
            <View style={styles.billIconWrap}>
              <Receipt size={16} color={Colors.caramelText} />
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
          <Pressable onPress={() => markBillPaid(unpaidBill.id)} style={styles.payNowBtn}>
            <Text style={styles.payNowText}>{translate(lang, 'payNow')}</Text>
          </Pressable>
        </LiquidGlass>
      )}

      {/* Quick Record Row — Liquid Glass Orbs */}
      <Text style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 18, marginBottom: 12 }]}>
        {translate(lang, 'quickRecord')}
      </Text>
      <View style={styles.quickRow}>
        <QuickCircle
          size={quickCircleSize}
          label={translate(lang, 'quickNew')}
          tint="rgba(248, 231, 216, 0.72)"
          icon={<Plus size={isSmallPhone ? 18 : 20} color={Colors.caramelText} />}
          onPress={() => onOpenQuickEntry()}
        />
        <QuickCircle
          size={quickCircleSize}
          label={translate(lang, 'quickCoffee')}
          tint="rgba(245, 224, 206, 0.72)"
          icon={<Coffee size={isSmallPhone ? 18 : 20} color="#B86B3B" />}
          onPress={() => onOpenQuickEntry({ categoryId: 'coffee' })}
        />
        <QuickCircle
          size={quickCircleSize}
          label={translate(lang, 'quickFood')}
          tint="rgba(220, 240, 230, 0.76)"
          icon={<Utensils size={isSmallPhone ? 18 : 20} color={Colors.sageText} />}
          onPress={() => onOpenQuickEntry({ categoryId: 'food' })}
        />
        <QuickCircle
          size={quickCircleSize}
          label={translate(lang, 'quickRide')}
          tint="rgba(250, 229, 225, 0.76)"
          icon={<Bike size={isSmallPhone ? 18 : 20} color={Colors.roseText} />}
          onPress={() => onOpenQuickEntry({ categoryId: 'transport' })}
        />
      </View>

      {/* Spending Summary Donut — Liquid Glass Card */}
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

      {/* Compact Liquid Glass Quick Shortcut Strip */}
      <LiquidGlass
        radius={Radii.lg}
        variant="default"
        style={{ marginTop: 14 }}
        contentStyle={styles.shortcutStrip}
      >
        <ShortcutMini
          icon={<ArrowLeftRight size={17} color={Colors.textPrimary} />}
          label={translate(lang, 'shortcutTransfer')}
          onPress={onOpenTransfer}
        />
        <ShortcutMini
          icon={<Receipt size={17} color={Colors.textPrimary} />}
          label={translate(lang, 'shortcutBills')}
          onPress={() => onNavigate('target')}
        />
        <ShortcutMini
          icon={<Target size={17} color={Colors.textPrimary} />}
          label={translate(lang, 'shortcutGoals')}
          onPress={() => onNavigate('target')}
        />
        <ShortcutMini
          icon={<BarChart3 size={17} color={Colors.textPrimary} />}
          label={translate(lang, 'shortcutReport')}
          onPress={() => onNavigate('analytics')}
        />
      </LiquidGlass>
    </ScrollView>
  );
});

function QuickCircle({
  size,
  label,
  tint,
  icon,
  onPress,
}: {
  size: number;
  label: string;
  tint: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickItem,
        pressed && { transform: [{ scale: 0.93 }], opacity: 0.85 },
      ]}
    >
      <LiquidGlass
        radius={size / 2}
        variant="orb"
        contentStyle={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tint,
        }}
      >
        {icon}
      </LiquidGlass>
      <Text style={styles.quickLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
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
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.shortcutMiniItem, pressed && { opacity: 0.7 }]}
    >
      {icon}
      <Text style={styles.shortcutMiniLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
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
  const strokeWidth = Math.round(size * 0.145);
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
            stroke="rgba(122, 109, 99, 0.12)"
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
    marginBottom: 16,
  },
  helloLabel: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  userName: {
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glassIconBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.caramel,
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
  sectionTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 13,
  },
  addPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  walletCarousel: {
    gap: 12,
    paddingBottom: 16,
  },
  walletCardOuter: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
  },
  walletCard: {
    borderRadius: Radii.lg,
    padding: 17,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  pawTopRight: {
    position: 'absolute',
    top: 10,
    right: 18,
  },
  pawMidRight: {
    position: 'absolute',
    top: 48,
    right: 52,
  },
  walletTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletNameBadge: {
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: Radii.pill,
    maxWidth: '80%',
  },
  walletNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  walletBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  walletBalance: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  walletSubLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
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
  budgetPct: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.caramelText,
  },
  budgetSub: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 4,
    marginBottom: 12,
  },
  progressTrack: {
    height: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(123, 182, 155, 0.22)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  catInlineText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.textSecondary,
    fontWeight: '600',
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
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  billTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  billAmount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginTop: 1,
  },
  payNowBtn: {
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  payNowText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  quickItem: {
    alignItems: 'center',
    gap: 7,
    width: '23%',
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  summaryHeader: {
    marginBottom: 14,
  },
  summarySub: {
    fontSize: 12.5,
    color: Colors.textMuted,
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
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  donutCenterSub: {
    fontSize: 9.5,
    color: Colors.textMuted,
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
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendLabel: {
    color: Colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  legendPct: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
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
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});

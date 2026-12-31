import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Download, FileSpreadsheet, FileText, Trash2, TrendingDown, X } from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate, translations } from '../i18n/translations';
import {
  formatCompactIDR,
  formatIDR,
  formatRelativeDate,
  formatSignedIDR,
  getMondayBasedDayIndex,
  getMonthKey,
} from '../utils/format';
import { LiquidGlass } from '../components/LiquidGlass';
import { KucingOren } from '../components/KucingOren';
import { CategoryIcon } from '../components/CategoryIcon';
import { AllTransactionsModal } from '../components/AllTransactionsModal';
import { getAnalyticsPeakQuote } from '../data/orenQuotes';
import { exportReportCsv, exportReportPdf } from '../utils/exportReport';

export const AnalyticsScreen = React.memo(function AnalyticsScreen() {
  const { gutter, barWidth, catCardWidth, bottomScrollPadding, scaleFont } = useResponsive();

  const user = useCashMeowStore((s) => s.user);
  const transactions = useCashMeowStore((s) => s.transactions);
  const wallets = useCashMeowStore((s) => s.wallets);
  const categories = useCashMeowStore((s) => s.categories);
  const budgets = useCashMeowStore((s) => s.budgets);
  const settings = useCashMeowStore((s) => s.settings);
  const deleteTransaction = useCashMeowStore((s) => s.deleteTransaction);
  const triggerOrenNote = useCashMeowStore((s) => s.triggerOrenNote);

  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [allTxOpen, setAllTxOpen] = useState(false);

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const currentMonth = getMonthKey();

  const {
    monthSpending,
    monthIncome,
    dailyTotals,
    peakDayIdx,
    maxDaily,
    categoryTotals,
    filteredTransactions,
  } = useMemo(() => {
    const monthTx = transactions.filter((t) => getMonthKey(new Date(t.date)) === currentMonth);
    const expenses = monthTx.filter((t) => t.type === 'expense');
    const spend = expenses.reduce((s, t) => s + t.amount, 0);
    const inc = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);

    const daily = [0, 0, 0, 0, 0, 0, 0];
    const now = Date.now();
    for (const tx of expenses) {
      const diffDays = (now - new Date(tx.date).getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays <= 7.5) {
        const idx = getMondayBasedDayIndex(new Date(tx.date));
        daily[idx] += tx.amount;
      }
    }

    let peakIdx = 0;
    let peakVal = 0;
    daily.forEach((v, idx) => {
      if (v > peakVal) {
        peakVal = v;
        peakIdx = idx;
      }
    });

    const catMap = new Map<string, number>();
    for (const tx of expenses) {
      catMap.set(tx.categoryId, (catMap.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const catTotals = categories
      .filter((c) => c.type === 'expense')
      .map((c) => ({
        category: c,
        amount: catMap.get(c.id) ?? 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const filtered = selectedCategoryId
      ? transactions.filter((t) => t.categoryId === selectedCategoryId)
      : transactions;

    return {
      monthSpending: spend,
      monthIncome: inc,
      dailyTotals: daily,
      peakDayIdx: peakVal > 0 ? peakIdx : -1,
      maxDaily: Math.max(1, ...daily),
      categoryTotals: catTotals,
      filteredTransactions: filtered.slice(0, 12),
    };
  }, [transactions, currentMonth, categories, selectedCategoryId]);

  const activeBarIdx = selectedDayIdx ?? (peakDayIdx >= 0 ? peakDayIdx : 3);
  const weekdays = translations[lang].weekdays;
  const weekdaysFull = translations[lang].weekdaysFull;
  const peakInsight = getAnalyticsPeakQuote(
    peakDayIdx >= 0 ? weekdaysFull[peakDayIdx] : '',
    peakDayIdx >= 0 ? formatCompactIDR(dailyTotals[peakDayIdx], lang, hidden) : '',
    lang
  );

  const handleExportPdf = async () => {
    try {
      const fileName = await exportReportPdf(
        user?.name ?? 'CashMeow',
        transactions,
        wallets,
        categories,
        lang
      );
      setExportStatus(`✓ ${fileName}`);
      triggerOrenNote(translate(lang, 'exportSuccess'), 'sultan');
    } catch {
      setExportStatus(lang === 'id' ? 'Gagal export PDF' : 'Failed to export PDF');
    }
  };

  const handleExportCsv = async () => {
    try {
      const fileName = await exportReportCsv(transactions, wallets, categories, lang);
      setExportStatus(`✓ ${fileName}`);
      triggerOrenNote(translate(lang, 'exportCopied'), 'wink');
    } catch {
      setExportStatus(lang === 'id' ? 'Gagal export CSV' : 'Failed to export CSV');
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
    >
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[styles.title, { fontSize: scaleFont(23) }]}>
            {translate(lang, 'analyticsTitle')}
          </Text>
          <Text style={styles.subtitle}>{translate(lang, 'monthlyReport')}</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => {
              setExportStatus('');
              setExportOpen(true);
            }}
          >
            <LiquidGlass radius={Radii.pill} variant="orb" contentStyle={styles.exportPill}>
              <Download size={14} color={Colors.textPrimary} />
              <Text style={styles.exportPillText}>{translate(lang, 'exportReport')}</Text>
            </LiquidGlass>
          </Pressable>
          <LiquidGlass radius={21} variant="caramel" contentStyle={styles.avatarWrap}>
            <KucingOren mood="chill" size={34} />
          </LiquidGlass>
        </View>
      </View>

      {/* Main 7-Day Bar Chart — Liquid Glass Card */}
      <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.chartCard}>
        <View style={styles.chartTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.chartLabel}>{translate(lang, 'totalSpending')}</Text>
            <Text
              style={[styles.chartAmount, TabularNumStyle, { fontSize: scaleFont(22) }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatIDR(monthSpending, hidden)}
            </Text>
          </View>
          <View style={styles.trendBadge}>
            <TrendingDown size={12} color={Colors.white} />
            <Text style={styles.trendText}>-12% {translate(lang, 'vsLastMonth')}</Text>
          </View>
        </View>

        {/* Interactive 7-Day Adaptive Bars */}
        <View style={styles.barsContainer}>
          {dailyTotals.map((val, idx) => {
            const active = idx === activeBarIdx;
            const heightPct = Math.max(18, Math.round((val / maxDaily) * 100));
            return (
              <Pressable
                key={idx}
                onPress={() => setSelectedDayIdx(idx)}
                style={styles.barCol}
              >
                {active && (
                  <View style={styles.barTooltip}>
                    <Text style={[styles.barTooltipText, TabularNumStyle]} numberOfLines={1}>
                      {formatCompactIDR(val, lang, hidden)}
                    </Text>
                  </View>
                )}
                <View style={[styles.barTrack, { width: barWidth }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${heightPct}%`,
                        backgroundColor: active ? Colors.caramel : 'rgba(226, 178, 138, 0.65)',
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barDay, active && styles.barDayActive]}>
                  {weekdays[idx]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Income / Net mini summary */}
        <View style={styles.miniCashflowRow}>
          <View style={styles.miniPill}>
            <Text style={styles.miniLabel}>{translate(lang, 'totalIncome')}</Text>
            <Text style={[styles.miniVal, TabularNumStyle, { color: Colors.sageText }]}>
              +{formatCompactIDR(monthIncome, lang, hidden)}
            </Text>
          </View>
          <View style={styles.miniPill}>
            <Text style={styles.miniLabel}>{translate(lang, 'netCashflow')}</Text>
            <Text style={[styles.miniVal, TabularNumStyle]}>
              {formatCompactIDR(monthIncome - monthSpending, lang, hidden)}
            </Text>
          </View>
        </View>
      </LiquidGlass>

      {/* Liquid Glass Kucing Oren Comment Strip */}
      <LiquidGlass
        radius={Radii.pill}
        variant="caramel"
        style={{ marginTop: 14 }}
        contentStyle={styles.orenStrip}
      >
        <KucingOren mood={peakInsight.mood} size={40} />
        <View style={styles.orenBubble}>
          <Text style={styles.orenBubbleText}>{peakInsight.text}</Text>
        </View>
      </LiquidGlass>

      {/* Adaptive Categories Carousel */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
          {translate(lang, 'categories')}
        </Text>
        {selectedCategoryId && (
          <Pressable onPress={() => setSelectedCategoryId(null)}>
            <Text style={styles.seeAll}>{translate(lang, 'seeAll')}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catGridRow}
      >
        {categoryTotals.slice(0, 5).map(({ category, amount }, index) => {
          const isSelected =
            selectedCategoryId === category.id || (!selectedCategoryId && index === 0);
          return (
            <Pressable
              key={category.id}
              onPress={() =>
                setSelectedCategoryId((prev) => (prev === category.id ? null : category.id))
              }
              style={{ width: catCardWidth }}
            >
              {isSelected ? (
                <View style={styles.catCardActive}>
                  <View style={[styles.catIconCircle, { backgroundColor: 'rgba(255,255,255,0.24)' }]}>
                    <CategoryIcon icon={category.icon} color={Colors.white} size={18} />
                  </View>
                  <Text
                    style={[styles.catAmount, TabularNumStyle, { color: Colors.white }]}
                    numberOfLines={1}
                  >
                    {formatCompactIDR(amount, lang, hidden)}
                  </Text>
                  <Text
                    style={[styles.catName, { color: 'rgba(255,255,255,0.92)' }]}
                    numberOfLines={1}
                  >
                    {lang === 'id' ? category.nameId : category.nameEn}
                  </Text>
                </View>
              ) : (
                <LiquidGlass radius={18} variant="card" contentStyle={styles.catCardGlass}>
                  <View style={[styles.catIconCircle, { backgroundColor: category.softBg }]}>
                    <CategoryIcon icon={category.icon} color={category.color} size={18} />
                  </View>
                  <Text style={[styles.catAmount, TabularNumStyle]} numberOfLines={1}>
                    {formatCompactIDR(amount, lang, hidden)}
                  </Text>
                  <Text style={styles.catName} numberOfLines={1}>
                    {lang === 'id' ? category.nameId : category.nameEn}
                  </Text>
                </LiquidGlass>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Monthly Budgets Per Category */}
      <Text style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 18, marginBottom: 10 }]}>
        {translate(lang, 'budgetThisMonth')}
      </Text>
      <View style={styles.budgetList}>
        {budgets.map((b) => {
          const cat = categories.find((c) => c.id === b.categoryId);
          if (!cat) return null;
          const spent = categoryTotals.find((ct) => ct.category.id === b.categoryId)?.amount ?? 0;
          const pct = Math.round((spent / Math.max(1, b.limitAmount)) * 100);
          const barColor =
            pct >= 90 ? Colors.rose : pct >= 70 ? Colors.amber : Colors.sage;
          const diff = b.limitAmount - spent;

          return (
            <LiquidGlass
              key={b.categoryId}
              radius={18}
              variant="card"
              contentStyle={styles.budgetCard}
            >
              <View style={styles.budgetRowTop}>
                <View style={styles.budgetCatLeft}>
                  <View style={[styles.budgetIcon, { backgroundColor: cat.softBg }]}>
                    <CategoryIcon icon={cat.icon} color={cat.color} size={15} />
                  </View>
                  <Text style={styles.budgetCatName} numberOfLines={1}>
                    {lang === 'id' ? cat.nameId : cat.nameEn}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.budgetRem,
                    TabularNumStyle,
                    diff < 0 && { color: Colors.roseText },
                  ]}
                >
                  {diff >= 0
                    ? translate(lang, 'remaining', { amount: formatCompactIDR(diff, lang, hidden) })
                    : translate(lang, 'overBy', {
                        amount: formatCompactIDR(Math.abs(diff), lang, hidden),
                      })}
                </Text>
              </View>
              <View style={styles.budgetTrack}>
                <View
                  style={[
                    styles.budgetFill,
                    { width: `${Math.min(100, pct)}%`, backgroundColor: barColor },
                  ]}
                />
              </View>
              <Text style={[styles.budgetMeta, TabularNumStyle]}>
                {formatIDR(spent, hidden)} / {formatIDR(b.limitAmount, hidden)} ({pct}%)
              </Text>
            </LiquidGlass>
          );
        })}
      </View>

      {/* Recent Transactions */}
      <View style={[styles.sectionHeader, { marginTop: 18 }]}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
          {translate(lang, 'recentTransactions')}
        </Text>
        <Pressable onPress={() => setAllTxOpen(true)} hitSlop={8}>
          <Text style={styles.seeAll}>{translate(lang, 'seeAll')}</Text>
        </Pressable>
      </View>

      <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.txListCard}>
        {filteredTransactions.length === 0 ? (
          <Text style={styles.emptyText}>{translate(lang, 'noTransactions')}</Text>
        ) : (
          filteredTransactions.map((tx, idx) => {
            const cat = categories.find((c) => c.id === tx.categoryId);
            const wallet = wallets.find((w) => w.id === tx.walletId);
            const amountColor =
              tx.type === 'income'
                ? Colors.sageText
                : tx.type === 'expense'
                ? Colors.roseText
                : Colors.textSecondary;

            return (
              <View
                key={tx.id}
                style={[styles.txRow, idx > 0 && styles.txDivider]}
              >
                <View
                  style={[
                    styles.txIconWrap,
                    { backgroundColor: cat?.softBg ?? Colors.cardSoft },
                  ]}
                >
                  <CategoryIcon
                    icon={tx.type === 'transfer' ? 'transfer' : cat?.icon}
                    color={cat?.color ?? Colors.caramelText}
                    size={17}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txMeta} numberOfLines={1}>
                    {formatRelativeDate(tx.date, lang)} • {wallet?.name ?? ''}
                  </Text>
                </View>
                <Text style={[styles.txAmount, TabularNumStyle, { color: amountColor }]}>
                  {formatSignedIDR(tx.amount, tx.type, hidden)}
                </Text>
                <Pressable
                  onPress={() => deleteTransaction(tx.id)}
                  hitSlop={8}
                  style={styles.deleteBtn}
                  accessibilityLabel="Delete transaction"
                >
                  <Trash2 size={14} color={Colors.textMuted} />
                </Pressable>
              </View>
            );
          })
        )}
      </LiquidGlass>

      {/* Export Modal */}
      {exportOpen && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setExportOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <LiquidGlass tier="floating" radius={26} variant="strong" style={styles.exportModal} contentStyle={{ padding: 20 }}>
              <View style={styles.modalHead}>
                <Text style={styles.modalTitle}>{translate(lang, 'exportModalTitle')}</Text>
                <Pressable onPress={() => setExportOpen(false)}>
                  <X size={20} color={Colors.textMuted} />
                </Pressable>
              </View>
              <Pressable onPress={() => void handleExportPdf()} style={styles.exportOptionBtn}>
                <FileText size={20} color={Colors.caramelText} />
                <Text style={styles.exportOptionText}>{translate(lang, 'exportPdfBtn')}</Text>
              </Pressable>
              <Pressable onPress={() => void handleExportCsv()} style={styles.exportOptionBtn}>
                <FileSpreadsheet size={20} color={Colors.sageText} />
                <Text style={styles.exportOptionText}>{translate(lang, 'exportCsvBtn')}</Text>
              </Pressable>
              {!!exportStatus && <Text style={styles.exportStatus}>{exportStatus}</Text>}
            </LiquidGlass>
          </View>
        </Modal>
      )}

      <AllTransactionsModal visible={allTxOpen} onClose={() => setAllTxOpen(false)} />
    </ScrollView>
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
    marginBottom: 16,
  },
  title: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  exportPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  avatarWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartCard: {
    padding: 16,
  },
  chartTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  chartLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  chartAmount: {
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.sage,
    borderRadius: Radii.pill,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  trendText: {
    color: Colors.white,
    fontSize: 10.5,
    fontWeight: '700',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 146,
    marginTop: 22,
    paddingTop: 24,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTooltip: {
    position: 'absolute',
    top: -4,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.glassBorderSubtle,
    zIndex: 5,
  },
  barTooltipText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  barTrack: {
    height: 92,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barDay: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 7,
  },
  barDayActive: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  miniCashflowRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  miniPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 11,
  },
  miniLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  miniVal: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  orenStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  orenBubble: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  orenBubbleText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 10,
  },
  sectionTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  seeAll: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.caramelText,
  },
  catGridRow: {
    gap: 10,
    paddingRight: 8,
  },
  catCardGlass: {
    padding: 12,
    gap: 6,
  },
  catCardActive: {
    backgroundColor: Colors.caramel,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.55)',
    padding: 12,
    gap: 6,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  catIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catAmount: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  catName: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  budgetList: {
    gap: 10,
  },
  budgetCard: {
    padding: 13,
  },
  budgetRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  budgetCatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  budgetIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetCatName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  budgetRem: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  budgetTrack: {
    height: 8,
    borderRadius: 5,
    backgroundColor: 'rgba(122, 109, 99, 0.12)',
    overflow: 'hidden',
  },
  budgetFill: {
    height: '100%',
    borderRadius: 5,
  },
  budgetMeta: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 6,
  },
  txListCard: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  txDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  txIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  txMeta: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  deleteBtn: {
    padding: 4,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13,
    color: Colors.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Colors.glassBackdrop,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  exportModal: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  exportOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
    padding: 14,
    marginBottom: 10,
  },
  exportOptionText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  exportStatus: {
    marginTop: 6,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.sageText,
    textAlign: 'center',
  },
});

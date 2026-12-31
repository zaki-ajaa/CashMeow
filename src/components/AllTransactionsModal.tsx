import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronLeft, Search, Trash2, X } from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatRelativeDate, formatSignedIDR } from '../utils/format';
import { TransactionType } from '../types/models';
import { AmbientBackdrop } from './AmbientBackdrop';
import { LiquidGlass } from './LiquidGlass';
import { CategoryIcon } from './CategoryIcon';

interface AllTransactionsModalProps {
  visible: boolean;
  onClose: () => void;
}

type FilterType = 'all' | TransactionType;

export function AllTransactionsModal({ visible, onClose }: AllTransactionsModalProps) {
  const { contentWidth, gutter, safeTop, safeBottom } = useResponsive();
  const transactions = useCashMeowStore((s) => s.transactions);
  const wallets = useCashMeowStore((s) => s.wallets);
  const categories = useCashMeowStore((s) => s.categories);
  const settings = useCashMeowStore((s) => s.settings);
  const deleteTransaction = useCashMeowStore((s) => s.deleteTransaction);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');

  const lang = settings.language;
  const hidden = settings.hideBalance;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== 'all' && tx.type !== filter) return false;
      if (!q) return true;
      const wallet = wallets.find((w) => w.id === tx.walletId)?.name.toLowerCase() ?? '';
      const cat = categories.find((c) => c.id === tx.categoryId);
      const catName = cat ? `${cat.nameId} ${cat.nameEn}`.toLowerCase() : '';
      return (
        tx.title.toLowerCase().includes(q) ||
        (tx.note ?? '').toLowerCase().includes(q) ||
        wallet.includes(q) ||
        catName.includes(q)
      );
    });
  }, [transactions, wallets, categories, filter, query]);

  if (!visible) return null;

  const filterLabels: { key: FilterType; label: string }[] = [
    { key: 'all', label: lang === 'id' ? 'Semua' : 'All' },
    { key: 'expense', label: translate(lang, 'expense') },
    { key: 'income', label: translate(lang, 'income') },
    { key: 'transfer', label: translate(lang, 'transfer') },
  ];

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.outerShell}>
        <View style={[styles.root, { width: Platform.OS === 'web' ? contentWidth : '100%' }]}>
          <AmbientBackdrop />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior="padding"
            keyboardVerticalOffset={Platform.OS === 'android' ? 12 : 0}
          >
            {/* Header */}
            <View style={[styles.header, { paddingTop: safeTop + 10, paddingHorizontal: gutter }]}>
              <Pressable onPress={onClose} accessibilityLabel="Back">
                <LiquidGlass radius={20} variant="orb" contentStyle={styles.backBtn}>
                  <ChevronLeft size={20} color={Colors.textPrimary} />
                </LiquidGlass>
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>
                  {lang === 'id' ? 'Semua Transaksi' : 'All Transactions'}
                </Text>
                <Text style={styles.countSub}>
                  {filtered.length} {lang === 'id' ? 'transaksi' : 'transactions'}
                </Text>
              </View>
            </View>

            {/* Search Bar */}
            <View style={{ paddingHorizontal: gutter, marginBottom: 10 }}>
              <LiquidGlass radius={16} variant="card" contentStyle={styles.searchBox}>
                <Search size={16} color={Colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={
                    lang === 'id'
                      ? 'Cari transaksi, kategori, atau dompet...'
                      : 'Search transactions, category, or wallet...'
                  }
                  placeholderTextColor={Colors.textMuted}
                  style={[styles.searchInput, { outlineStyle: 'none' } as any]}
                />
                {query.length > 0 && (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <X size={15} color={Colors.textMuted} />
                  </Pressable>
                )}
              </LiquidGlass>
            </View>

            {/* Type Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: gutter, gap: 8, paddingBottom: 12 }}
            >
              {filterLabels.map((item) => {
                const active = filter === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFilter(item.key)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Full Transactions List */}
            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: gutter,
                paddingBottom: safeBottom + 24,
              }}
              showsVerticalScrollIndicator={false}
            >
              <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.listCard}>
                {filtered.length === 0 ? (
                  <Text style={styles.emptyText}>{translate(lang, 'noTransactions')}</Text>
                ) : (
                  filtered.map((tx, idx) => {
                    const cat = categories.find((c) => c.id === tx.categoryId);
                    const wallet = wallets.find((w) => w.id === tx.walletId);
                    const amtColor =
                      tx.type === 'income'
                        ? Colors.sageText
                        : tx.type === 'expense'
                        ? Colors.roseText
                        : Colors.textSecondary;

                    return (
                      <View key={tx.id} style={[styles.row, idx > 0 && styles.divider]}>
                        <View
                          style={[
                            styles.iconWrap,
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
                        <Text style={[styles.txAmt, TabularNumStyle, { color: amtColor }]}>
                          {formatSignedIDR(tx.amount, tx.type, hidden)}
                        </Text>
                        <Pressable
                          onPress={() => deleteTransaction(tx.id)}
                          hitSlop={8}
                          style={styles.delBtn}
                        >
                          <Trash2 size={14} color={Colors.textMuted} />
                        </Pressable>
                      </View>
                    );
                  })
                )}
              </LiquidGlass>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    backgroundColor: Colors.canvasDeep,
    alignItems: 'center',
  },
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  countSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  filterPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.white,
    borderWidth: 1.2,
    borderColor: Colors.cardBorder,
  },
  filterPillActive: {
    backgroundColor: Colors.caramel,
    borderColor: Colors.caramel,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.white,
  },
  listCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  txMeta: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txAmt: {
    fontSize: 13,
    fontWeight: '900',
  },
  delBtn: {
    padding: 4,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 13,
    color: Colors.textMuted,
  },
});

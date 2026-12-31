import React, { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Minus,
  Pencil,
  Plus,
  PlusCircle,
  Trash2,
} from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { getWalletPalette, WALLET_PALETTES } from '../theme/walletColors';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatIDR, formatRelativeDate, formatSignedIDR } from '../utils/format';
import { Wallet, WalletType } from '../types/models';
import { WalletTypeIcon } from '../components/CategoryIcon';
import { LiquidGlass } from '../components/LiquidGlass';
import { KucingOren, PawWatermark } from '../components/KucingOren';
import { FadeSlideIn, SpringPressable } from '../components/Motion';
import { KeyboardModalSheet } from '../components/KeyboardModalSheet';

interface WalletsScreenProps {
  openAddTrigger?: number;
  openTransferTrigger?: number;
  onQuickLog?: () => void;
}

export const WalletsScreen = React.memo(function WalletsScreen({
  openAddTrigger,
  openTransferTrigger,
  onQuickLog,
}: WalletsScreenProps) {
  const { gutter, bottomScrollPadding, scaleFont } = useResponsive();
  const wallets = useCashMeowStore((s) => s.wallets);
  const transactions = useCashMeowStore((s) => s.transactions);
  const settings = useCashMeowStore((s) => s.settings);
  const addWallet = useCashMeowStore((s) => s.addWallet);
  const updateWallet = useCashMeowStore((s) => s.updateWallet);
  const deleteWallet = useCashMeowStore((s) => s.deleteWallet);
  const transferBetweenWallets = useCashMeowStore((s) => s.transferBetweenWallets);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const triggerOrenNote = useCashMeowStore((s) => s.triggerOrenNote);

  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [expandedWalletId, setExpandedWalletId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [wName, setWName] = useState('');
  const [wSub, setWSub] = useState('');
  const [wType, setWType] = useState<WalletType>('ewallet');
  const [wBalance, setWBalance] = useState('');
  const [wAccent, setWAccent] = useState<Wallet['accent']>('sand');

  const [eName, setEName] = useState('');
  const [eSub, setESub] = useState('');
  const [eType, setEType] = useState<WalletType>('ewallet');
  const [eBalance, setEBalance] = useState('');
  const [eAccent, setEAccent] = useState<Wallet['accent']>('sand');
  const [adjustDelta, setAdjustDelta] = useState('');
  const [eError, setEError] = useState('');

  const [fromId, setFromId] = useState(wallets[0]?.id ?? '');
  const [toId, setToId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [tfAmount, setTfAmount] = useState('100000');
  const [tfNote, setTfNote] = useState('');
  const [tfError, setTfError] = useState('');

  const lastAddTriggerRef = useRef(0);
  const lastTransferTriggerRef = useRef(0);

  React.useEffect(() => {
    if (openAddTrigger && openAddTrigger > lastAddTriggerRef.current) {
      lastAddTriggerRef.current = openAddTrigger;
      setAddOpen(true);
    }
  }, [openAddTrigger]);

  React.useEffect(() => {
    if (openTransferTrigger && openTransferTrigger > lastTransferTriggerRef.current) {
      lastTransferTriggerRef.current = openTransferTrigger;
      setFromId(wallets[0]?.id ?? '');
      setToId(wallets[1]?.id ?? wallets[0]?.id ?? '');
      setTfError('');
      setTransferOpen(true);
    }
  }, [openTransferTrigger, wallets]);

  const lang = settings.language;
  const hidden = settings.hideBalance;

  const { totalBalance, allocations, recentTransfers } = useMemo(() => {
    const total = wallets.reduce((sum, w) => sum + w.balance, 0);
    const alloc = wallets.map((w) => {
      const palette = getWalletPalette(w.accent);
      return {
        id: w.id,
        name: w.name,
        color: palette.main,
        pct: total > 0 ? Math.round((w.balance / total) * 100) : 0,
      };
    });
    const transfers = transactions.filter((t) => t.type === 'transfer').slice(0, 4);
    return { totalBalance: total, allocations: alloc, recentTransfers: transfers };
  }, [wallets, transactions]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      triggerOrenNote(translate(lang, 'refreshedNote'), 'wink');
    }, 480);
  };

  const openTransferFrom = (walletId: string) => {
    setFromId(walletId);
    const other = wallets.find((w) => w.id !== walletId);
    setToId(other?.id ?? walletId);
    setTfError('');
    setTransferOpen(true);
  };

  const openEditWallet = (w: Wallet) => {
    setEditingWallet(w);
    setEName(w.name);
    setESub(w.subtitle);
    setEType(w.type);
    setEBalance(String(w.balance));
    setEAccent(w.accent);
    setAdjustDelta('');
    setEError('');
  };

  const handleAdjustBalance = (sign: 1 | -1) => {
    const delta = parseInt(adjustDelta.replace(/[^\d]/g, ''), 10) || 0;
    if (delta <= 0) return;
    const current = parseInt(eBalance.replace(/[^\d]/g, ''), 10) || 0;
    const next = Math.max(0, current + sign * delta);
    setEBalance(String(next));
    setAdjustDelta('');
  };

  const handleSaveWallet = () => {
    if (!wName.trim()) return;
    const numeric = parseInt(wBalance.replace(/[^\d]/g, ''), 10) || 0;
    void addWallet({
      name: wName,
      subtitle: wSub,
      type: wType,
      balance: numeric,
      accent: wAccent,
    });
    setWName('');
    setWSub('');
    setWBalance('');
    setAddOpen(false);
  };

  const handleUpdateWallet = () => {
    if (!editingWallet || !eName.trim()) return;
    const numeric = Math.max(0, parseInt(eBalance.replace(/[^\d]/g, ''), 10) || 0);
    void updateWallet(editingWallet.id, {
      name: eName,
      subtitle: eSub,
      type: eType,
      balance: numeric,
      accent: eAccent,
    });
    setEditingWallet(null);
  };

  const handleDeleteWallet = async () => {
    if (!editingWallet) return;
    if (wallets.length <= 1) {
      setEError(translate(lang, 'deleteWalletConfirm'));
      return;
    }
    const ok = await deleteWallet(editingWallet.id);
    if (ok) {
      setEditingWallet(null);
      triggerOrenNote(translate(lang, 'walletDeletedNote'), 'chill');
    } else {
      setEError(translate(lang, 'deleteWalletConfirm'));
    }
  };

  const handleTransfer = () => {
    const numeric = parseInt(tfAmount.replace(/[^\d]/g, ''), 10) || 0;
    if (numeric <= 0) return;
    const res = transferBetweenWallets(fromId, toId, numeric, tfNote);
    if (!res.ok) {
      setTfError(
        translate(lang, res.error === 'same' ? 'transferSameError' : 'transferInsufficientError')
      );
      return;
    }
    setTfError('');
    setTfNote('');
    setTransferOpen(false);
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
      {/* Header */}
      <FadeSlideIn delay={0} offsetY={10}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={[styles.title, { fontSize: scaleFont(24) }]}>
              {translate(lang, 'walletsTitle')}
            </Text>
            <Text style={styles.subtitle}>{translate(lang, 'walletsSubtitle')}</Text>
          </View>
          <SpringPressable onPress={toggleHideBalance}>
            <LiquidGlass radius={21} variant="orb" contentStyle={styles.iconGlass}>
              {hidden ? (
                <EyeOff size={18} color={Colors.textPrimary} />
              ) : (
                <Eye size={18} color={Colors.textPrimary} />
              )}
            </LiquidGlass>
          </SpringPressable>
        </View>
      </FadeSlideIn>

      {/* Bold Total Asset Hero Card */}
      <FadeSlideIn delay={45} offsetY={12}>
        <LinearGradient
          colors={['#EE8B44', '#C95A1C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.totalCard}
        >
          <View style={styles.totalPaw} pointerEvents="none">
            <PawWatermark size={54} color="rgba(255,255,255,0.20)" />
          </View>

          <View style={styles.totalTopRow}>
            <Text style={styles.totalLabel}>{translate(lang, 'totalBalance')}</Text>
            <View style={styles.pocketCountHero}>
              <Text style={styles.pocketCountHeroText}>
                {translate(lang, 'pocketsCount', { count: wallets.length })}
              </Text>
            </View>
          </View>

          <Text
            style={[styles.totalValue, TabularNumStyle, { fontSize: scaleFont(28) }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatIDR(totalBalance, hidden)}
          </Text>

          <View style={styles.totalActions}>
            <SpringPressable
              onPress={() => openTransferFrom(wallets[0]?.id ?? '')}
              containerStyle={{ flex: 1 }}
              style={styles.heroActionBtn}
            >
              <ArrowLeftRight size={15} color={Colors.caramelDark} strokeWidth={2.5} />
              <Text style={styles.heroActionText} numberOfLines={1}>
                {translate(lang, 'transferBetween')}
              </Text>
            </SpringPressable>
            <SpringPressable onPress={() => setAddOpen(true)} style={styles.heroAddBtn}>
              <Plus size={18} color={Colors.white} strokeWidth={2.8} />
            </SpringPressable>
          </View>
        </LinearGradient>
      </FadeSlideIn>

      {/* Wallet Allocation Stacked Bar */}
      <FadeSlideIn delay={90} offsetY={12}>
        <LiquidGlass radius={Radii.lg} variant="card" style={{ marginBottom: 16 }} contentStyle={styles.allocCard}>
          <Text style={styles.allocTitle}>{translate(lang, 'walletAllocation')}</Text>
          <View style={styles.allocTrack}>
            {allocations
              .filter((a) => a.pct > 0)
              .map((a) => (
                <View
                  key={a.id}
                  style={[
                    styles.allocSegment,
                    { flex: Math.max(4, a.pct), backgroundColor: a.color },
                  ]}
                />
              ))}
          </View>
          <View style={styles.allocLegendRow}>
            {allocations.map((a) => (
              <View key={a.id} style={styles.allocPill}>
                <View style={[styles.allocDot, { backgroundColor: a.color }]} />
                <Text style={styles.allocPillText}>
                  {a.name} {a.pct}%
                </Text>
              </View>
            ))}
          </View>
        </LiquidGlass>
      </FadeSlideIn>

      {/* Rich Full-Detail Pocket Cards */}
      <FadeSlideIn delay={130} offsetY={12}>
        <View style={styles.listGap}>
          {wallets.map((w) => {
            const palette = getWalletPalette(w.accent);
            const accentColor = palette.main;
            const badgeBg = palette.soft;

            const typeLabel = translate(
              lang,
              w.type === 'bank' ? 'typeBank' : w.type === 'ewallet' ? 'typeEwallet' : 'typeCash'
            );
            const cleanSub =
              !w.subtitle || w.subtitle.toLowerCase() === typeLabel.toLowerCase()
                ? typeLabel
                : `${w.subtitle} • ${typeLabel}`;

            const sharePct = totalBalance > 0 ? Math.round((w.balance / totalBalance) * 100) : 0;
            const isExpanded = expandedWalletId === w.id;
            const pocketTx = transactions
              .filter((t) => t.walletId === w.id || t.toWalletId === w.id)
              .slice(0, 3);

            return (
              <View
                key={w.id}
                style={[styles.pocketCard, { borderLeftColor: accentColor }]}
              >
                <View style={styles.pocketHeaderRow}>
                  <View
                    style={[
                      styles.walletIconBox,
                      { backgroundColor: badgeBg, borderColor: accentColor },
                    ]}
                  >
                    <WalletTypeIcon type={w.type} color={accentColor} size={22} />
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={styles.pocketNameRow}>
                      <Text style={styles.walletName} numberOfLines={1}>
                        {w.name}
                      </Text>
                      <View style={[styles.shareBadge, { backgroundColor: badgeBg }]}>
                        <Text style={[styles.shareBadgeText, TabularNumStyle, { color: accentColor }]}>
                          {sharePct}%
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.walletSub} numberOfLines={1}>
                      {cleanSub}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 5 }}>
                    <Text
                      style={[styles.walletRowBal, TabularNumStyle, { fontSize: scaleFont(16) }]}
                    >
                      {formatIDR(w.balance, hidden)}
                    </Text>
                    <SpringPressable
                      scaleTo={0.92}
                      onPress={() => openEditWallet(w)}
                      style={styles.editWalletPill}
                      accessibilityLabel={`Edit ${w.name}`}
                    >
                      <Pencil size={11} color={Colors.caramelDark} />
                      <Text style={styles.editWalletPillText}>{translate(lang, 'edit')}</Text>
                    </SpringPressable>
                  </View>
                </View>

                {/* Per-Pocket Action Bar */}
                <View style={styles.pocketActionsRow}>
                  <SpringPressable
                    scaleTo={0.96}
                    onPress={() => onQuickLog?.()}
                    containerStyle={{ flex: 1 }}
                    style={styles.pocketMiniBtn}
                  >
                    <PlusCircle size={14} color={Colors.caramelDark} />
                    <Text style={styles.pocketMiniBtnText}>
                      {translate(lang, 'quickLogPocket')}
                    </Text>
                  </SpringPressable>

                  <SpringPressable
                    scaleTo={0.96}
                    onPress={() => openTransferFrom(w.id)}
                    containerStyle={{ flex: 1 }}
                    style={styles.pocketMiniBtn}
                  >
                    <ArrowLeftRight size={14} color={Colors.sageText} />
                    <Text style={styles.pocketMiniBtnText}>
                      {translate(lang, 'transfer')}
                    </Text>
                  </SpringPressable>

                  <SpringPressable
                    scaleTo={0.96}
                    onPress={() => setExpandedWalletId((prev) => (prev === w.id ? null : w.id))}
                    containerStyle={{ flex: 1.35 }}
                    style={[styles.pocketMiniBtn, isExpanded && styles.pocketMiniBtnActive]}
                  >
                    <Text style={styles.pocketMiniBtnText}>
                      {translate(lang, 'recentActivity')}
                    </Text>
                    {isExpanded ? (
                      <ChevronUp size={14} color={Colors.textSecondary} />
                    ) : (
                      <ChevronDown size={14} color={Colors.textSecondary} />
                    )}
                  </SpringPressable>
                </View>

                {isExpanded && (
                  <View style={styles.pocketTxWrap}>
                    {pocketTx.length === 0 ? (
                      <Text style={styles.emptyMini}>{translate(lang, 'noPocketActivity')}</Text>
                    ) : (
                      pocketTx.map((tx, idx) => (
                        <View
                          key={tx.id}
                          style={[styles.pocketTxRow, idx > 0 && styles.pocketTxDivider]}
                        >
                          <Text style={styles.pocketTxTitle} numberOfLines={1}>
                            {tx.title}
                          </Text>
                          <Text
                            style={[
                              styles.pocketTxAmt,
                              TabularNumStyle,
                              {
                                color:
                                  tx.type === 'income'
                                    ? Colors.sageText
                                    : tx.type === 'expense'
                                    ? Colors.roseText
                                    : Colors.textSecondary,
                              },
                            ]}
                          >
                            {formatSignedIDR(tx.amount, tx.type, hidden)}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </FadeSlideIn>

      {/* Recent Transfers Section */}
      <FadeSlideIn delay={175} offsetY={12}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(16), marginTop: 20, marginBottom: 10 }]}>
          {translate(lang, 'recentTransfers')}
        </Text>
        <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.transferHistoryCard}>
          {recentTransfers.length === 0 ? (
            <View style={styles.emptyTransferRow}>
              <KucingOren mood="chill" size={38} />
              <Text style={styles.emptyTransferText}>{translate(lang, 'noTransfersYet')}</Text>
            </View>
          ) : (
            recentTransfers.map((tx, idx) => (
              <View key={tx.id} style={[styles.tfRow, idx > 0 && styles.pocketTxDivider]}>
                <View style={styles.tfIconWrap}>
                  <ArrowLeftRight size={15} color={Colors.caramelDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tfTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.tfMeta}>{formatRelativeDate(tx.date, lang)}</Text>
                </View>
                <Text style={[styles.tfAmt, TabularNumStyle]}>{formatIDR(tx.amount, hidden)}</Text>
              </View>
            ))
          )}
        </LiquidGlass>
      </FadeSlideIn>

      {/* Add Wallet Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={addOpen}
        title={translate(lang, 'addWallet')}
        onClose={() => setAddOpen(false)}
      >
        <Text style={styles.fieldLabel}>{translate(lang, 'walletName')}</Text>
        <TextInput
          value={wName}
          onChangeText={setWName}
          placeholder={translate(lang, 'walletNamePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>{translate(lang, 'walletType')}</Text>
        <View style={styles.pillRow}>
          {(['bank', 'ewallet', 'cash'] as WalletType[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setWType(t)}
              style={[styles.choicePill, wType === t && styles.choicePillActive]}
            >
              <Text style={[styles.choicePillText, wType === t && styles.choicePillTextActive]}>
                {translate(
                  lang,
                  t === 'bank' ? 'typeBank' : t === 'ewallet' ? 'typeEwallet' : 'typeCash'
                )}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>{translate(lang, 'initialBalance')}</Text>
        <TextInput
          value={wBalance}
          onChangeText={setWBalance}
          keyboardType="numeric"
          placeholder="500000"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>
          {lang === 'id' ? 'No. Rekening / Catatan (Opsional)' : 'Account / Label (Optional)'}
        </Text>
        <TextInput
          value={wSub}
          onChangeText={setWSub}
          placeholder={translate(lang, 'walletSubtitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>
          {lang === 'id' ? 'Warna Dompet' : 'Pocket Color'}
        </Text>
        <View style={styles.accentRow}>
          {WALLET_PALETTES.map((p) => {
            const active = wAccent === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => setWAccent(p.id)}
                style={[
                  styles.colorChip,
                  { backgroundColor: active ? p.soft : Colors.white, borderColor: active ? p.main : Colors.cardBorder },
                ]}
              >
                <View style={[styles.accentDot, { backgroundColor: p.main }]} />
                <Text style={[styles.colorChipText, active && { color: p.dark }]}>
                  {lang === 'id' ? p.labelId : p.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SpringPressable onPress={handleSaveWallet} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'saveWallet')}</Text>
        </SpringPressable>
      </KeyboardModalSheet>

      {/* Edit / Manage Wallet Sheet (Edit, +/- Balance, Delete) */}
      <KeyboardModalSheet
        visible={!!editingWallet}
        title={translate(lang, 'editWallet')}
        onClose={() => setEditingWallet(null)}
      >
        <Text style={styles.fieldLabel}>{translate(lang, 'walletName')}</Text>
        <TextInput
          value={eName}
          onChangeText={setEName}
          placeholder={translate(lang, 'walletNamePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>{translate(lang, 'walletType')}</Text>
        <View style={styles.pillRow}>
          {(['bank', 'ewallet', 'cash'] as WalletType[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setEType(t)}
              style={[styles.choicePill, eType === t && styles.choicePillActive]}
            >
              <Text style={[styles.choicePillText, eType === t && styles.choicePillTextActive]}>
                {translate(
                  lang,
                  t === 'bank' ? 'typeBank' : t === 'ewallet' ? 'typeEwallet' : 'typeCash'
                )}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.fieldLabel}>{translate(lang, 'balanceLabel')}</Text>
        <TextInput
          value={eBalance}
          onChangeText={setEBalance}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={Colors.textMuted}
          style={[styles.input, TabularNumStyle]}
        />

        <Text style={styles.fieldLabel}>{translate(lang, 'adjustBalance')}</Text>
        <View style={styles.adjustRow}>
          <TextInput
            value={adjustDelta}
            onChangeText={setAdjustDelta}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={Colors.textMuted}
            style={[styles.input, styles.adjustInput, TabularNumStyle]}
          />
          <SpringPressable
            scaleTo={0.94}
            onPress={() => handleAdjustBalance(1)}
            style={styles.adjustBtnPlus}
          >
            <Plus size={14} color={Colors.white} strokeWidth={2.8} />
            <Text style={styles.adjustBtnText}>{translate(lang, 'addAmount')}</Text>
          </SpringPressable>
          <SpringPressable
            scaleTo={0.94}
            onPress={() => handleAdjustBalance(-1)}
            style={styles.adjustBtnMinus}
          >
            <Minus size={14} color={Colors.white} strokeWidth={2.8} />
            <Text style={styles.adjustBtnText}>{translate(lang, 'subtractAmount')}</Text>
          </SpringPressable>
        </View>

        <Text style={styles.fieldLabel}>
          {lang === 'id' ? 'No. Rekening / Catatan (Opsional)' : 'Account / Label (Optional)'}
        </Text>
        <TextInput
          value={eSub}
          onChangeText={setESub}
          placeholder={translate(lang, 'walletSubtitlePlaceholder')}
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>
          {lang === 'id' ? 'Warna Dompet' : 'Pocket Color'}
        </Text>
        <View style={styles.accentRow}>
          {WALLET_PALETTES.map((p) => {
            const active = eAccent === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => setEAccent(p.id)}
                style={[
                  styles.colorChip,
                  {
                    backgroundColor: active ? p.soft : Colors.white,
                    borderColor: active ? p.main : Colors.cardBorder,
                  },
                ]}
              >
                <View style={[styles.accentDot, { backgroundColor: p.main }]} />
                <Text style={[styles.colorChipText, active && { color: p.dark }]}>
                  {lang === 'id' ? p.labelId : p.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {!!eError && <Text style={styles.errorText}>{eError}</Text>}

        <SpringPressable onPress={handleUpdateWallet} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'saveWallet')}</Text>
        </SpringPressable>

        <SpringPressable
          onPress={() => void handleDeleteWallet()}
          style={styles.deleteDangerBtn}
        >
          <Trash2 size={15} color={Colors.roseText} />
          <Text style={styles.deleteDangerText}>{translate(lang, 'deleteWallet')}</Text>
        </SpringPressable>
      </KeyboardModalSheet>

      {/* Transfer Keyboard-Safe Sheet */}
      <KeyboardModalSheet
        visible={transferOpen}
        title={translate(lang, 'transferBetween')}
        onClose={() => setTransferOpen(false)}
      >
        <Text style={styles.fieldLabel}>{translate(lang, 'fromWallet')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {wallets.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => setFromId(w.id)}
              style={[styles.choicePill, fromId === w.id && styles.choicePillActive]}
            >
              <Text
                style={[styles.choicePillText, fromId === w.id && styles.choicePillTextActive]}
              >
                {w.name} ({formatIDR(w.balance, hidden)})
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>{translate(lang, 'toWallet')}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {wallets.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => setToId(w.id)}
              style={[styles.choicePill, toId === w.id && styles.choicePillActive]}
            >
              <Text
                style={[styles.choicePillText, toId === w.id && styles.choicePillTextActive]}
              >
                {w.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.fieldLabel}>{translate(lang, 'transferAmount')}</Text>
        <TextInput
          value={tfAmount}
          onChangeText={setTfAmount}
          keyboardType="numeric"
          placeholder="100000"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        <Text style={styles.fieldLabel}>{translate(lang, 'transferNote')}</Text>
        <TextInput
          value={tfNote}
          onChangeText={setTfNote}
          placeholder="Top-up e-wallet"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
        />

        {!!tfError && <Text style={styles.errorText}>{tfError}</Text>}

        <SpringPressable onPress={handleTransfer} style={styles.submitBtn}>
          <Text style={styles.submitBtnText}>{translate(lang, 'transferCta')}</Text>
        </SpringPressable>
      </KeyboardModalSheet>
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
    marginBottom: 14,
  },
  title: {
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  iconGlass: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalCard: {
    borderRadius: Radii.lg,
    padding: 20,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  totalPaw: {
    position: 'absolute',
    right: 14,
    top: 10,
  },
  totalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 13,
    fontWeight: '700',
  },
  pocketCountHero: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderRadius: Radii.pill,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  pocketCountHeroText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  totalValue: {
    color: Colors.white,
    fontWeight: '900',
    marginTop: 6,
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  totalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.white,
    borderRadius: Radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  heroActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  heroAddBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.26)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  allocCard: {
    padding: 15,
  },
  allocTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  allocTrack: {
    flexDirection: 'row',
    height: 11,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 3,
    backgroundColor: '#EFE4D6',
  },
  allocSegment: {
    height: '100%',
    borderRadius: 4,
  },
  allocLegendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  allocPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF9F2',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: Radii.pill,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  allocDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  allocPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  listGap: {
    gap: 12,
  },
  pocketCard: {
    backgroundColor: Colors.cardSolid,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    borderLeftWidth: 5,
    padding: 15,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  pocketHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  walletIconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pocketNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletName: {
    fontSize: 15.5,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  shareBadge: {
    borderRadius: Radii.pill,
    paddingVertical: 2,
    paddingHorizontal: 7,
  },
  shareBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  walletSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  walletRowBal: {
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  pocketActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  pocketMiniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFF9F2',
    borderWidth: 1.2,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  pocketMiniBtnActive: {
    backgroundColor: Colors.caramelSoft,
    borderColor: Colors.caramel,
  },
  pocketMiniBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  pocketTxWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    gap: 6,
  },
  pocketTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 3,
  },
  pocketTxDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 8,
  },
  pocketTxTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  pocketTxAmt: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  emptyMini: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: 4,
  },
  sectionTitle: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  transferHistoryCard: {
    padding: 14,
  },
  emptyTransferRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emptyTransferText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  tfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  tfIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.caramelSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tfTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  tfMeta: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  tfAmt: {
    fontSize: 13.5,
    fontWeight: '900',
    color: Colors.textPrimary,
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
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choicePill: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: Radii.pill,
    backgroundColor: Colors.white,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
  },
  choicePillActive: {
    backgroundColor: Colors.caramel,
    borderColor: Colors.caramel,
  },
  choicePillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  choicePillTextActive: {
    color: Colors.white,
  },
  accentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: Radii.pill,
    borderWidth: 1.4,
  },
  accentDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  colorChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  errorText: {
    marginTop: 10,
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.roseText,
  },
  submitBtn: {
    marginTop: 18,
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  editWalletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.caramelSoft,
    borderRadius: Radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  editWalletPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.caramelDark,
  },
  adjustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  adjustInput: {
    flex: 1,
    paddingVertical: 9,
  },
  adjustBtnPlus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.sage,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  adjustBtnMinus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.rose,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  adjustBtnText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '800',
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

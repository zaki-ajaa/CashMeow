import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeftRight, Eye, EyeOff, Plus, X } from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatIDR } from '../utils/format';
import { Wallet, WalletType } from '../types/models';
import { WalletTypeIcon } from '../components/CategoryIcon';
import { LiquidGlass } from '../components/LiquidGlass';
import { PawWatermark } from '../components/KucingOren';

interface WalletsScreenProps {
  openAddTrigger?: number;
  openTransferTrigger?: number;
}

export const WalletsScreen = React.memo(function WalletsScreen({
  openAddTrigger,
  openTransferTrigger,
}: WalletsScreenProps) {
  const { gutter, bottomScrollPadding, scaleFont } = useResponsive();
  const wallets = useCashMeowStore((s) => s.wallets);
  const settings = useCashMeowStore((s) => s.settings);
  const addWallet = useCashMeowStore((s) => s.addWallet);
  const transferBetweenWallets = useCashMeowStore((s) => s.transferBetweenWallets);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);

  const [addOpen, setAddOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const [wName, setWName] = useState('');
  const [wSub, setWSub] = useState('');
  const [wType, setWType] = useState<WalletType>('ewallet');
  const [wBalance, setWBalance] = useState('');
  const [wAccent, setWAccent] = useState<Wallet['accent']>('sand');

  const [fromId, setFromId] = useState(wallets[0]?.id ?? '');
  const [toId, setToId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [tfAmount, setTfAmount] = useState('100000');
  const [tfNote, setTfNote] = useState('');
  const [tfError, setTfError] = useState('');

  React.useEffect(() => {
    if (openAddTrigger) setAddOpen(true);
  }, [openAddTrigger]);

  React.useEffect(() => {
    if (openTransferTrigger) {
      setFromId(wallets[0]?.id ?? '');
      setToId(wallets[1]?.id ?? wallets[0]?.id ?? '');
      setTfError('');
      setTransferOpen(true);
    }
  }, [openTransferTrigger, wallets]);

  const lang = settings.language;
  const hidden = settings.hideBalance;
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

  const handleSaveWallet = () => {
    if (!wName.trim()) return;
    const numeric = parseInt(wBalance.replace(/[^\d]/g, ''), 10) || 0;
    addWallet({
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
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={[styles.title, { fontSize: scaleFont(23) }]}>
            {translate(lang, 'walletsTitle')}
          </Text>
          <Text style={styles.subtitle}>{translate(lang, 'walletsSubtitle')}</Text>
        </View>
        <Pressable onPress={toggleHideBalance}>
          <LiquidGlass radius={21} variant="orb" contentStyle={styles.iconGlass}>
            {hidden ? (
              <EyeOff size={18} color={Colors.textPrimary} />
            ) : (
              <Eye size={18} color={Colors.textPrimary} />
            )}
          </LiquidGlass>
        </Pressable>
      </View>

      {/* Total Balance Hero */}
      <LinearGradient
        colors={['#E2A572', '#C57441']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.totalCard}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.6, y: 0.7 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.totalPaw} pointerEvents="none">
          <PawWatermark size={48} color="rgba(255,255,255,0.18)" />
        </View>
        <Text style={styles.totalLabel}>{translate(lang, 'totalBalance')}</Text>
        <Text
          style={[styles.totalValue, TabularNumStyle, { fontSize: scaleFont(27) }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatIDR(totalBalance, hidden)}
        </Text>
        <View style={styles.totalActions}>
          <Pressable
            onPress={() => {
              setFromId(wallets[0]?.id ?? '');
              setToId(wallets[1]?.id ?? wallets[0]?.id ?? '');
              setTfError('');
              setTransferOpen(true);
            }}
            style={styles.heroActionBtn}
          >
            <ArrowLeftRight size={15} color={Colors.textPrimary} />
            <Text style={styles.heroActionText} numberOfLines={1}>
              {translate(lang, 'transferBetween')}
            </Text>
          </Pressable>
          <Pressable onPress={() => setAddOpen(true)} style={styles.heroAddBtn}>
            <Plus size={17} color={Colors.white} />
          </Pressable>
        </View>
      </LinearGradient>

      {/* Wallet Liquid Glass Cards List */}
      <View style={styles.listGap}>
        {wallets.map((w) => {
          const badgeBg =
            w.accent === 'caramel'
              ? Colors.caramelSoft
              : w.accent === 'sage'
              ? Colors.sageSoft
              : w.accent === 'rose'
              ? Colors.roseSoft
              : Colors.sandSoft;
          const badgeFg =
            w.accent === 'caramel'
              ? Colors.caramelText
              : w.accent === 'sage'
              ? Colors.sageText
              : w.accent === 'rose'
              ? Colors.roseText
              : Colors.textSecondary;

          return (
            <LiquidGlass
              key={w.id}
              radius={Radii.lg}
              variant="card"
              contentStyle={styles.walletRowCard}
            >
              <View style={[styles.walletIconBox, { backgroundColor: badgeBg }]}>
                <WalletTypeIcon type={w.type} color={badgeFg} size={22} />
              </View>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.walletName} numberOfLines={1}>
                  {w.name}
                </Text>
                <Text style={styles.walletSub} numberOfLines={1}>
                  {w.subtitle} •{' '}
                  {translate(
                    lang,
                    w.type === 'bank' ? 'typeBank' : w.type === 'ewallet' ? 'typeEwallet' : 'typeCash'
                  )}
                </Text>
              </View>
              <Text style={[styles.walletRowBal, TabularNumStyle, { fontSize: scaleFont(15) }]}>
                {formatIDR(w.balance, hidden)}
              </Text>
            </LiquidGlass>
          );
        })}
      </View>

      {/* Add Wallet Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}>
          <LiquidGlass radius={28} variant="strong" style={styles.modalGlassWrap} contentStyle={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{translate(lang, 'addWallet')}</Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <X size={20} color={Colors.textMuted} />
              </Pressable>
            </View>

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
                    {translate(lang, t === 'bank' ? 'typeBank' : t === 'ewallet' ? 'typeEwallet' : 'typeCash')}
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

            <Text style={styles.fieldLabel}>{lang === 'id' ? 'Catatan / Sublabel' : 'Sublabel'}</Text>
            <TextInput
              value={wSub}
              onChangeText={setWSub}
              placeholder={translate(lang, 'walletSubtitlePlaceholder')}
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <View style={styles.accentRow}>
              {(['caramel', 'sand', 'sage', 'rose'] as Wallet['accent'][]).map((acc) => {
                const bg =
                  acc === 'caramel'
                    ? Colors.caramel
                    : acc === 'sage'
                    ? Colors.sage
                    : acc === 'rose'
                    ? Colors.rose
                    : Colors.sand;
                return (
                  <Pressable
                    key={acc}
                    onPress={() => setWAccent(acc)}
                    style={[
                      styles.accentDot,
                      { backgroundColor: bg },
                      wAccent === acc && styles.accentDotActive,
                    ]}
                  />
                );
              })}
            </View>

            <Pressable onPress={handleSaveWallet} style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>{translate(lang, 'saveWallet')}</Text>
            </Pressable>
          </LiquidGlass>
        </View>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        visible={transferOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setTransferOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <LiquidGlass radius={28} variant="strong" style={styles.modalGlassWrap} contentStyle={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{translate(lang, 'transferBetween')}</Text>
              <Pressable onPress={() => setTransferOpen(false)}>
                <X size={20} color={Colors.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>{translate(lang, 'fromWallet')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
              {wallets.map((w) => (
                <Pressable
                  key={w.id}
                  onPress={() => setFromId(w.id)}
                  style={[styles.choicePill, fromId === w.id && styles.choicePillActive]}
                >
                  <Text style={[styles.choicePillText, fromId === w.id && styles.choicePillTextActive]}>
                    {w.name} ({formatIDR(w.balance, hidden)})
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>{translate(lang, 'toWallet')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
              {wallets.map((w) => (
                <Pressable
                  key={w.id}
                  onPress={() => setToId(w.id)}
                  style={[styles.choicePill, toId === w.id && styles.choicePillActive]}
                >
                  <Text style={[styles.choicePillText, toId === w.id && styles.choicePillTextActive]}>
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

            <Pressable onPress={handleTransfer} style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>{translate(lang, 'transferCta')}</Text>
            </Pressable>
          </LiquidGlass>
        </View>
      </Modal>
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
    marginBottom: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
  },
  totalPaw: {
    position: 'absolute',
    right: 16,
    top: 12,
  },
  totalLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },
  totalValue: {
    color: Colors.white,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 16,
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
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: Radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  heroActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  heroAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listGap: {
    gap: 12,
  },
  walletRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
  },
  walletIconBox: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  walletSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  walletRowBal: {
    fontWeight: '800',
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
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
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
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: Colors.divider,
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
    gap: 12,
    marginTop: 16,
  },
  accentDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  accentDotActive: {
    borderColor: Colors.textPrimary,
    transform: [{ scale: 1.1 }],
  },
  errorText: {
    marginTop: 10,
    fontSize: 12.5,
    fontWeight: '600',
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
    fontWeight: '700',
  },
});

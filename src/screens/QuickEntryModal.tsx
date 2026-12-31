import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Check, ChevronLeft, Sparkles } from 'lucide-react-native';
import { Colors, Radii, TabularNumStyle } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { formatIDR } from '../utils/format';
import { parseMagicInput } from '../utils/magicParser';
import { TransactionType } from '../types/models';
import { KucingOren, PawWatermark } from '../components/KucingOren';
import { LiquidGlass } from '../components/LiquidGlass';
import { AmbientBackdrop } from '../components/AmbientBackdrop';
import { CategoryIcon, WalletTypeIcon } from '../components/CategoryIcon';

interface QuickEntryModalProps {
  visible: boolean;
  initialCategoryId?: string;
  autoFocusMagic?: boolean;
  onClose: () => void;
}

const SLIDER_MAX = 500_000;
const QUICK_AMOUNTS = [10_000, 25_000, 50_000, 100_000];

export function QuickEntryModal({
  visible,
  initialCategoryId,
  autoFocusMagic = false,
  onClose,
}: QuickEntryModalProps) {
  const { contentWidth, gutter, safeTop, safeBottom, scaleFont } = useResponsive();
  const wallets = useCashMeowStore((s) => s.wallets);
  const categories = useCashMeowStore((s) => s.categories);
  const settings = useCashMeowStore((s) => s.settings);
  const addTransaction = useCashMeowStore((s) => s.addTransaction);

  const [type, setType] = useState<TransactionType>('expense');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ?? wallets[0]?.id ?? '');
  const [amount, setAmount] = useState(25_000);
  const [amountInput, setAmountInput] = useState('25000');
  const [categoryId, setCategoryId] = useState('coffee');
  const [magicText, setMagicText] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [sliderWidth, setSliderWidth] = useState(260);

  const magicInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const prevVisibleRef = useRef(false);
  const lang = settings.language;

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      setType('expense');
      setWalletId(wallets[0]?.id ?? '');
      setToWalletId(wallets[1]?.id ?? wallets[0]?.id ?? '');
      setAmount(25_000);
      setAmountInput('25000');
      setCategoryId(initialCategoryId ?? categories.find((c) => c.type === 'expense')?.id ?? 'coffee');
      setMagicText('');
      setNoteTitle('');
      if (autoFocusMagic) {
        setTimeout(() => magicInputRef.current?.focus(), 220);
      }
    }
    prevVisibleRef.current = visible;
  }, [visible, initialCategoryId, autoFocusMagic, wallets, categories]);

  const parsedMagic = useMemo(
    () => parseMagicInput(magicText, wallets, categories),
    [magicText, wallets, categories]
  );

  useEffect(() => {
    if (!magicText.trim()) return;
    if (parsedMagic.amount && parsedMagic.amount > 0) {
      setAmount(parsedMagic.amount);
      setAmountInput(String(parsedMagic.amount));
    }
    setType(parsedMagic.type);
    if (parsedMagic.walletId) setWalletId(parsedMagic.walletId);
    if (parsedMagic.toWalletId) setToWalletId(parsedMagic.toWalletId);
    if (parsedMagic.categoryId) setCategoryId(parsedMagic.categoryId);
    if (parsedMagic.title) setNoteTitle(parsedMagic.title);
  }, [parsedMagic, magicText]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type]
  );

  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
  const selectedCategory =
    categories.find((c) => c.id === categoryId) ?? activeCategories[0];

  const sliderProgress = Math.min(1, Math.max(0, amount / SLIDER_MAX));

  const updateAmountFromSlider = (locationX: number) => {
    const ratio = Math.min(1, Math.max(0, locationX / Math.max(1, sliderWidth)));
    const stepped = Math.max(5_000, Math.round((ratio * SLIDER_MAX) / 5_000) * 5_000);
    setAmount(stepped);
    setAmountInput(String(stepped));
  };

  const handleSave = () => {
    if (amount <= 0 || !selectedWallet) return;
    const catName = selectedCategory
      ? lang === 'id'
        ? selectedCategory.nameId
        : selectedCategory.nameEn
      : translate(lang, 'expense');

    addTransaction({
      type,
      amount,
      categoryId: type === 'transfer' ? 'transfer' : selectedCategory?.id ?? 'food',
      walletId: selectedWallet.id,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      title: noteTitle.trim() || catName,
      note: magicText.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.outerShell}>
        <View style={[styles.root, { width: contentWidth }]}>
          <AmbientBackdrop />

          {/* Curved Muted Caramel Header + Peeking Kucing Oren */}
          <LinearGradient
            colors={['#E2A470', '#C97B47']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.curvedHeader, { paddingTop: safeTop + 10, height: safeTop + 108 }]}
          >
            <View style={styles.paw1} pointerEvents="none">
              <PawWatermark size={30} color="rgba(255,255,255,0.20)" />
            </View>
            <View style={styles.paw2} pointerEvents="none">
              <PawWatermark size={24} color="rgba(255,255,255,0.16)" />
            </View>

            <View style={[styles.headerRow, { paddingHorizontal: gutter }]}>
              <Pressable onPress={onClose} accessibilityLabel="Back">
                <LiquidGlass radius={20} variant="orb" contentStyle={styles.glassBackBtn}>
                  <ChevronLeft size={20} color={Colors.textPrimary} />
                </LiquidGlass>
              </Pressable>
              <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
                {translate(lang, 'recordTransaction')}
              </Text>
              <View style={{ width: 40 }} />
            </View>
          </LinearGradient>

          {/* Peeking Kucing Oren overlapping the curved header bottom */}
          <View style={styles.peekingCatWrap} pointerEvents="none">
            <KucingOren
              mood={amount >= 250_000 && type === 'expense' ? 'curious' : 'chill'}
              size={76}
              peeking
            />
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior="padding"
            keyboardVerticalOffset={Platform.OS === 'android' ? 12 : 0}
          >
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={{
                paddingHorizontal: gutter,
                paddingTop: 4,
                paddingBottom: safeBottom + 32,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
            {/* Segmented Liquid Glass Type Tabs */}
            <LiquidGlass radius={Radii.pill} variant="default" style={{ marginBottom: 14 }} contentStyle={styles.typeBar}>
              {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => {
                const active = type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => {
                      setType(t);
                      if (t === 'income') setCategoryId('salary');
                      if (t === 'expense') setCategoryId('coffee');
                    }}
                    style={[styles.typePill, active && styles.typePillActive]}
                  >
                    <Text style={[styles.typePillText, active && styles.typePillTextActive]}>
                      {translate(lang, t)}
                    </Text>
                  </Pressable>
                );
              })}
            </LiquidGlass>

            {/* From Wallet Selector */}
            <Text style={styles.sectionLabel}>{translate(lang, 'fromWallet')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.walletStrip}
            >
              {wallets.map((w) => {
                const active = w.id === selectedWallet?.id;
                return (
                  <Pressable key={w.id} onPress={() => setWalletId(w.id)}>
                    <LiquidGlass
                      radius={16}
                      variant={active ? 'caramel' : 'card'}
                      contentStyle={[
                        styles.walletSelectCard,
                        active && styles.walletSelectCardActive,
                      ]}
                    >
                      <View
                        style={[
                          styles.walletMiniIcon,
                          { backgroundColor: active ? 'rgba(255,255,255,0.85)' : Colors.cardSoft },
                        ]}
                      >
                        <WalletTypeIcon
                          type={w.type}
                          color={active ? Colors.caramelText : Colors.textSecondary}
                          size={16}
                        />
                      </View>
                      <View>
                        <Text style={styles.walletSelectName}>{w.name}</Text>
                        <Text style={[styles.walletSelectBal, TabularNumStyle]}>
                          {formatIDR(w.balance, settings.hideBalance)}
                        </Text>
                      </View>
                    </LiquidGlass>
                  </Pressable>
                );
              })}
            </ScrollView>

            {type === 'transfer' && (
              <>
                <Text style={styles.sectionLabel}>{translate(lang, 'toWallet')}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.walletStrip}
                >
                  {wallets
                    .filter((w) => w.id !== selectedWallet?.id)
                    .map((w) => {
                      const active = w.id === toWalletId;
                      return (
                        <Pressable key={w.id} onPress={() => setToWalletId(w.id)}>
                          <LiquidGlass
                            radius={16}
                            variant={active ? 'caramel' : 'card'}
                            contentStyle={styles.walletSelectCard}
                          >
                            <Text style={styles.walletSelectName}>{w.name}</Text>
                          </LiquidGlass>
                        </Pressable>
                      );
                    })}
                </ScrollView>
              </>
            )}

            {/* Nominal — Liquid Glass Card with Interactive Slider + Quick Pills */}
            <Text style={styles.sectionLabel}>{translate(lang, 'amount')}</Text>
            <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.amountCard}>
              <View style={styles.amountDisplayRow}>
                <Text style={[styles.rpPrefix, { fontSize: scaleFont(22) }]}>Rp</Text>
                <TextInput
                  value={amountInput}
                  onChangeText={(txt) => {
                    const digits = txt.replace(/[^\d]/g, '');
                    setAmountInput(digits);
                    setAmount(parseInt(digits, 10) || 0);
                  }}
                  keyboardType="numeric"
                  style={[
                    styles.amountInput,
                    TabularNumStyle,
                    { fontSize: scaleFont(29) },
                    { outlineStyle: 'none' } as any,
                  ]}
                />
              </View>

              {/* Interactive Touch Slider with Glowing Liquid Glass Thumb */}
              <Pressable
                onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
                onPress={(e) => updateAmountFromSlider(e.nativeEvent.locationX)}
                style={styles.sliderHitArea}
              >
                <View style={styles.sliderTrack}>
                  <View style={[styles.sliderFill, { width: `${sliderProgress * 100}%` }]} />
                </View>
                <View
                  style={[
                    styles.sliderThumb,
                    { left: Math.max(0, sliderProgress * sliderWidth - 14) },
                  ]}
                />
              </Pressable>

              {/* Quick Amount Pills */}
              <View style={styles.quickAmtRow}>
                {QUICK_AMOUNTS.map((val) => {
                  const active = amount === val;
                  const label = lang === 'id' ? `${val / 1000}rb` : `${val / 1000}k`;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => {
                        setAmount(val);
                        setAmountInput(String(val));
                      }}
                      style={[styles.quickAmtPill, active && styles.quickAmtPillActive]}
                    >
                      <Text
                        style={[
                          styles.quickAmtText,
                          TabularNumStyle,
                          active && styles.quickAmtTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </LiquidGlass>

            {/* Liquid Glass Magic Input & Category Section */}
            <Text style={styles.sectionLabel}>{translate(lang, 'magicInputAndCategory')}</Text>
            <LiquidGlass radius={18} variant="strong" contentStyle={styles.magicBar}>
              <Sparkles size={17} color={Colors.caramelText} />
              <TextInput
                ref={magicInputRef}
                value={magicText}
                onChangeText={setMagicText}
                placeholder={translate(lang, 'magicPlaceholder')}
                placeholderTextColor={Colors.textMuted}
                style={[styles.magicInput, { outlineStyle: 'none' } as any]}
              />
            </LiquidGlass>

            {/* Live Parsed Chips */}
            {magicText.trim().length > 0 && (
              <View style={styles.parsedChipsRow}>
                {parsedMagic.amount && (
                  <View style={[styles.parsedChip, { backgroundColor: Colors.roseSoft }]}>
                    <Text style={styles.parsedChipText}>{formatIDR(parsedMagic.amount)}</Text>
                  </View>
                )}
                {selectedCategory && (
                  <View style={[styles.parsedChip, { backgroundColor: Colors.caramelSoft }]}>
                    <Text style={styles.parsedChipText}>
                      {lang === 'id' ? selectedCategory.nameId : selectedCategory.nameEn}
                    </Text>
                  </View>
                )}
                {selectedWallet && (
                  <View style={[styles.parsedChip, { backgroundColor: Colors.sageSoft }]}>
                    <Text style={styles.parsedChipText}>{selectedWallet.name}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Circular Category Picker */}
            {type !== 'transfer' && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
              >
                {activeCategories.map((cat) => {
                  const active = cat.id === selectedCategory?.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategoryId(cat.id)}
                      style={styles.catItem}
                    >
                      <LiquidGlass
                        radius={26}
                        variant={active ? 'caramel' : 'orb'}
                        contentStyle={[
                          styles.catCircle,
                          { backgroundColor: cat.softBg },
                          active && styles.catCircleActive,
                        ]}
                      >
                        <CategoryIcon icon={cat.icon} color={cat.color} size={20} />
                      </LiquidGlass>
                      <Text
                        style={[styles.catLabel, active && styles.catLabelActive]}
                        numberOfLines={1}
                      >
                        {lang === 'id' ? cat.nameId : cat.nameEn}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {/* Optional Note Title */}
            <TextInput
              value={noteTitle}
              onChangeText={setNoteTitle}
              placeholder={translate(lang, 'notePlaceholder')}
              placeholderTextColor={Colors.textMuted}
              style={[styles.noteInput, { outlineStyle: 'none' } as any]}
            />

            {/* Full-width Glossy Caramel CTA */}
            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [styles.ctaWrap, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
            >
              <LinearGradient
                colors={['#E29F6C', '#C77844']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaBtn}
              >
                <Text style={[styles.ctaText, TabularNumStyle]}>
                  {translate(lang, 'saveAmount', { amount: formatIDR(amount) })}
                </Text>
                <Check size={18} color={Colors.white} />
              </LinearGradient>
            </Pressable>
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
  curvedHeader: {
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    overflow: 'hidden',
  },
  paw1: {
    position: 'absolute',
    right: 26,
    top: 16,
  },
  paw2: {
    position: 'absolute',
    left: 52,
    bottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  glassBackBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontWeight: '800',
    color: Colors.white,
  },
  peekingCatWrap: {
    alignItems: 'center',
    marginTop: -44,
    zIndex: 10,
  },
  scroll: {
    flex: 1,
  },
  typeBar: {
    flexDirection: 'row',
    padding: 4,
  },
  typePill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  typePillActive: {
    backgroundColor: Colors.caramel,
  },
  typePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  typePillTextActive: {
    color: Colors.white,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 8,
    marginBottom: 8,
  },
  walletStrip: {
    gap: 10,
    paddingBottom: 6,
  },
  walletSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  walletSelectCardActive: {
    borderColor: Colors.caramel,
  },
  walletMiniIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletSelectName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  walletSelectBal: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  amountCard: {
    padding: 18,
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rpPrefix: {
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  amountInput: {
    fontWeight: '800',
    color: Colors.textPrimary,
    minWidth: 120,
    textAlign: 'center',
  },
  sliderHitArea: {
    height: 36,
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 10,
  },
  sliderTrack: {
    height: 8,
    borderRadius: 5,
    backgroundColor: 'rgba(216, 137, 85, 0.2)',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: Colors.caramel,
    borderRadius: 5,
  },
  sliderThumb: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 3,
    borderColor: Colors.caramel,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  quickAmtRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickAmtPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: Colors.glassBorderSubtle,
    alignItems: 'center',
  },
  quickAmtPillActive: {
    backgroundColor: Colors.caramel,
    borderColor: Colors.caramel,
  },
  quickAmtText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  quickAmtTextActive: {
    color: Colors.white,
  },
  magicBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  magicInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  parsedChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  parsedChip: {
    borderRadius: Radii.pill,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  parsedChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  catRow: {
    gap: 14,
    paddingVertical: 14,
  },
  catItem: {
    alignItems: 'center',
    width: 62,
    gap: 6,
  },
  catCircle: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catCircleActive: {
    borderWidth: 2,
    borderColor: Colors.caramel,
  },
  catLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  catLabelActive: {
    color: Colors.caramelText,
    fontWeight: '800',
  },
  noteInput: {
    backgroundColor: 'rgba(255,255,255,0.82)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
    marginBottom: 16,
  },
  ctaWrap: {
    borderRadius: Radii.pill,
    overflow: 'hidden',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 6,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: Radii.pill,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.white,
  },
});

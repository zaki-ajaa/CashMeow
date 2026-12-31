import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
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

const SLIDER_MID_RATIO = 0.4;
const SLIDER_MID_AMT = 100_000;
const SLIDER_MAX = 500_000;
const QUICK_AMOUNTS = [10_000, 25_000, 50_000, 100_000];

/** Smooth piecewise curve: 0..40% = 0..100rb (step 1rb), 40..100% = 100rb..500rb (step 5rb) */
function sliderRatioToAmount(ratio: number): number {
  const r = Math.min(1, Math.max(0, ratio));
  if (r <= SLIDER_MID_RATIO) {
    const raw = (r / SLIDER_MID_RATIO) * SLIDER_MID_AMT;
    return Math.max(1_000, Math.round(raw / 1_000) * 1_000);
  }
  const raw =
    SLIDER_MID_AMT + ((r - SLIDER_MID_RATIO) / (1 - SLIDER_MID_RATIO)) * (SLIDER_MAX - SLIDER_MID_AMT);
  return Math.min(SLIDER_MAX, Math.round(raw / 5_000) * 5_000);
}

function amountToSliderRatio(amt: number): number {
  if (amt <= 0) return 0;
  if (amt <= SLIDER_MID_AMT) {
    return (amt / SLIDER_MID_AMT) * SLIDER_MID_RATIO;
  }
  const clamped = Math.min(SLIDER_MAX, amt);
  return (
    SLIDER_MID_RATIO +
    ((clamped - SLIDER_MID_AMT) / (SLIDER_MAX - SLIDER_MID_AMT)) * (1 - SLIDER_MID_RATIO)
  );
}

function formatGroupedDigits(val: number): string {
  if (!val || val <= 0) return '';
  return Math.round(val)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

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
  const [displayAmount, setDisplayAmount] = useState(25_000);
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [rawDigits, setRawDigits] = useState('25000');
  const [categoryId, setCategoryId] = useState('coffee');
  const [magicText, setMagicText] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [sliderWidth, setSliderWidth] = useState(260);
  const [isSliding, setIsSliding] = useState(false);

  const magicInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const prevVisibleRef = useRef(false);
  const sliderWidthRef = useRef(260);
  const dragStartXRef = useRef(0);
  const lastHapticStepRef = useRef(-1);
  const displayAmountRef = useRef(25_000);
  const rollRafRef = useRef<number | null>(null);

  const sliderAnim = useRef(new Animated.Value(amountToSliderRatio(25_000))).current;
  const thumbScale = useRef(new Animated.Value(1)).current;
  const tooltipOpacity = useRef(new Animated.Value(0)).current;
  const amountPulse = useRef(new Animated.Value(1)).current;

  const lang = settings.language;

  const animateSliderTo = (targetAmt: number, animateNumber = false) => {
    const ratio = amountToSliderRatio(targetAmt);
    Animated.spring(sliderAnim, {
      toValue: ratio,
      tension: 120,
      friction: 16,
      useNativeDriver: false,
    }).start();

    if (rollRafRef.current !== null) {
      cancelAnimationFrame(rollRafRef.current);
      rollRafRef.current = null;
    }

    if (!animateNumber) {
      displayAmountRef.current = targetAmt;
      setDisplayAmount(targetAmt);
      return;
    }

    const from = displayAmountRef.current;
    const to = targetAmt;
    if (from === to) return;

    Animated.sequence([
      Animated.timing(amountPulse, { toValue: 1.06, duration: 90, useNativeDriver: true }),
      Animated.spring(amountPulse, { toValue: 1, tension: 180, friction: 14, useNativeDriver: true }),
    ]).start();

    const duration = 220;
    const startTs = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTs;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out for Apple-like smooth deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round((from + (to - from) * eased) / 1_000) * 1_000;
      const next = t >= 1 ? to : val;
      displayAmountRef.current = next;
      setDisplayAmount(next);
      if (t < 1) {
        rollRafRef.current = requestAnimationFrame(tick);
      } else {
        rollRafRef.current = null;
      }
    };
    rollRafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rollRafRef.current !== null) cancelAnimationFrame(rollRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      setType('expense');
      setWalletId(wallets[0]?.id ?? '');
      setToWalletId(wallets[1]?.id ?? wallets[0]?.id ?? '');
      setAmount(25_000);
      setDisplayAmount(25_000);
      displayAmountRef.current = 25_000;
      setRawDigits('25000');
      setIsEditingAmount(false);
      sliderAnim.setValue(amountToSliderRatio(25_000));
      setCategoryId(initialCategoryId ?? categories.find((c) => c.type === 'expense')?.id ?? 'coffee');
      setMagicText('');
      setNoteTitle('');
      if (autoFocusMagic) {
        setTimeout(() => magicInputRef.current?.focus(), 220);
      }
    }
    prevVisibleRef.current = visible;
  }, [visible, initialCategoryId, autoFocusMagic, wallets, categories, sliderAnim]);

  const parsedMagic = useMemo(
    () => parseMagicInput(magicText, wallets, categories),
    [magicText, wallets, categories]
  );

  useEffect(() => {
    if (!magicText.trim()) return;
    if (parsedMagic.amount && parsedMagic.amount > 0) {
      setAmount(parsedMagic.amount);
      setRawDigits(String(parsedMagic.amount));
      animateSliderTo(parsedMagic.amount, true);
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

  const applyDragAtX = (x: number) => {
    const w = Math.max(1, sliderWidthRef.current);
    const ratio = Math.min(1, Math.max(0, x / w));
    // Directly drive Animated.Value for silky 60fps movement
    sliderAnim.setValue(ratio);
    const nextAmt = sliderRatioToAmount(ratio);
    if (nextAmt !== displayAmountRef.current) {
      displayAmountRef.current = nextAmt;
      setDisplayAmount(nextAmt);
      setAmount(nextAmt);
      setRawDigits(String(nextAmt));

      if (Platform.OS !== 'web') {
        const milestone = Math.floor(nextAmt / 10_000);
        if (milestone !== lastHapticStepRef.current) {
          lastHapticStepRef.current = milestone;
          void Haptics.selectionAsync().catch(() => {});
        }
      }
    }
  };

  const endSlideGesture = () => {
    setIsSliding(false);
    Animated.parallel([
      Animated.spring(thumbScale, { toValue: 1, tension: 180, friction: 14, useNativeDriver: true }),
      Animated.timing(tooltipOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start();
  };

  const sliderPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        if (rollRafRef.current !== null) {
          cancelAnimationFrame(rollRafRef.current);
          rollRafRef.current = null;
        }
        setIsEditingAmount(false);
        setIsSliding(true);
        const startX = evt.nativeEvent.locationX;
        dragStartXRef.current = startX;
        applyDragAtX(startX);
        Animated.parallel([
          Animated.spring(thumbScale, {
            toValue: 1.24,
            tension: 200,
            friction: 14,
            useNativeDriver: true,
          }),
          Animated.timing(tooltipOpacity, { toValue: 1, duration: 120, useNativeDriver: true }),
        ]).start();
      },
      onPanResponderMove: (_evt, gestureState) => {
        applyDragAtX(dragStartXRef.current + gestureState.dx);
      },
      onPanResponderRelease: () => {
        endSlideGesture();
      },
      onPanResponderTerminate: () => {
        endSlideGesture();
      },
    })
  ).current;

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

  const fillWidth = sliderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(1, sliderWidth)],
    extrapolate: 'clamp',
  });

  const thumbLeft = sliderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, sliderWidth - 30)],
    extrapolate: 'clamp',
  });

  const tooltipLeft = sliderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, sliderWidth - 96)],
    extrapolate: 'clamp',
  });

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
              scrollEnabled={!isSliding}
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
                      if (t === 'income') {
                        setCategoryId(categories.find((c) => c.type === 'income')?.id ?? 'salary');
                      }
                      if (t === 'expense') {
                        setCategoryId(categories.find((c) => c.type === 'expense')?.id ?? 'coffee');
                      }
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

            {/* Nominal — Liquid Glass Card with Smooth 60fps Draggable Slider + Quick Pills */}
            <Text style={styles.sectionLabel}>{translate(lang, 'amount')}</Text>
            <LiquidGlass radius={Radii.lg} variant="card" contentStyle={styles.amountCard}>
              <Animated.View
                style={[styles.amountDisplayRow, { transform: [{ scale: amountPulse }] }]}
              >
                <Text style={[styles.rpPrefix, { fontSize: scaleFont(22) }]}>Rp</Text>
                <TextInput
                  value={isEditingAmount ? rawDigits : formatGroupedDigits(displayAmount)}
                  onFocus={() => {
                    setIsEditingAmount(true);
                    setRawDigits(amount > 0 ? String(amount) : '');
                  }}
                  onBlur={() => setIsEditingAmount(false)}
                  onChangeText={(txt) => {
                    const digits = txt.replace(/[^\d]/g, '');
                    setRawDigits(digits);
                    const parsed = parseInt(digits, 10) || 0;
                    setAmount(parsed);
                    displayAmountRef.current = parsed;
                    setDisplayAmount(parsed);
                    animateSliderTo(parsed, false);
                  }}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  style={[
                    styles.amountInput,
                    TabularNumStyle,
                    { fontSize: scaleFont(30) },
                    { outlineStyle: 'none' } as any,
                  ]}
                />
              </Animated.View>

              {/* Smooth 60fps PanResponder Draggable Slider */}
              <View
                style={styles.sliderHitArea}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) {
                    sliderWidthRef.current = w;
                    setSliderWidth(w);
                  }
                }}
                {...sliderPanResponder.panHandlers}
              >
                {/* Live Floating Pill Tooltip while dragging */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.sliderTooltip,
                    {
                      left: tooltipLeft,
                      opacity: tooltipOpacity,
                    },
                  ]}
                >
                  <Text style={[styles.sliderTooltipText, TabularNumStyle]} numberOfLines={1}>
                    {formatIDR(displayAmount)}
                  </Text>
                </Animated.View>

                <View style={styles.sliderTrack} pointerEvents="none">
                  <Animated.View style={[styles.sliderFill, { width: fillWidth }]} />
                </View>

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.sliderThumb,
                    {
                      left: thumbLeft,
                      transform: [{ scale: thumbScale }],
                    },
                  ]}
                >
                  <View style={styles.sliderThumbInnerDot} />
                </Animated.View>
              </View>

              <View style={styles.sliderScaleRow}>
                <Text style={styles.sliderScaleText}>Rp 1rb</Text>
                <Text style={styles.sliderScaleText}>Rp 100rb</Text>
                <Text style={styles.sliderScaleText}>Rp 500rb</Text>
              </View>

              {/* Quick Amount Pills */}
              <View style={styles.quickAmtRow}>
                {QUICK_AMOUNTS.map((val) => {
                  const active = amount === val;
                  const label = lang === 'id' ? `${val / 1000}rb` : `${val / 1000}k`;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => {
                        setIsEditingAmount(false);
                        setAmount(val);
                        setRawDigits(String(val));
                        animateSliderTo(val, true);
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
    height: 48,
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 2,
  },
  sliderTooltip: {
    position: 'absolute',
    top: -22,
    width: 96,
    alignItems: 'center',
    backgroundColor: Colors.textPrimary,
    borderRadius: Radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 8,
    zIndex: 8,
  },
  sliderTooltipText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  sliderTrack: {
    height: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(216, 137, 85, 0.22)',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: Colors.caramel,
    borderRadius: 6,
  },
  sliderThumb: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderWidth: 3,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  sliderThumbInnerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.caramel,
  },
  sliderScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  sliderScaleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textMuted,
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

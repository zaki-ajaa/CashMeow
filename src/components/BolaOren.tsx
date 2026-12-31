import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  ArrowLeftRight,
  Eye,
  EyeOff,
  Lock,
  PenLine,
  PiggyBank,
  Sparkles,
  X,
} from 'lucide-react-native';
import { Colors, Radii } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { LiquidGlass } from './LiquidGlass';
import { KucingOren } from './KucingOren';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { getOrbMenuQuote, getReactionQuote } from '../data/orenQuotes';
import { CatMood } from '../types/models';

interface BolaOrenProps {
  budgetRemainingPct: number;
  defaultMood: CatMood;
  onQuickAdd: () => void;
  onMagicChat: () => void;
  onTransfer: () => void;
  onDepositGoal: () => void;
  onTriggerPin: () => void;
}

const EDGE_MARGIN = 12;

/**
 * AssistiveTouch-inspired draggable Liquid Glass floating orange cat orb ('Bola Oren').
 * Dynamically adapts to every phone screen resolution & orientation, features snap-to-edge
 * spring physics, contextual floating note bubble, and spring-animated Liquid Glass shortcut menu.
 */
export const BolaOren = React.memo(function BolaOren({
  budgetRemainingPct,
  defaultMood,
  onQuickAdd,
  onMagicChat,
  onTransfer,
  onDepositGoal,
  onTriggerPin,
}: BolaOrenProps) {
  const { contentWidth, windowHeight, safeTop, safeBottom, isSmallPhone } = useResponsive();
  const orbSize = isSmallPhone ? 52 : 58;

  const settings = useCashMeowStore((s) => s.settings);
  const floatingNote = useCashMeowStore((s) => s.floatingNote);
  const dismissOrenNote = useCashMeowStore((s) => s.dismissOrenNote);
  const triggerOrenNote = useCashMeowStore((s) => s.triggerOrenNote);
  const toggleHideBalance = useCashMeowStore((s) => s.toggleHideBalance);
  const toggleBolaOren = useCashMeowStore((s) => s.toggleBolaOren);
  const setLanguage = useCashMeowStore((s) => s.setLanguage);

  const [menuOpen, setMenuOpen] = useState(false);
  const [dockedSide, setDockedSide] = useState<'left' | 'right'>('right');

  const boundsRef = useRef({
    contentWidth,
    windowHeight,
    safeTop,
    safeBottom,
    orbSize,
    dockedSide: 'right' as 'left' | 'right',
  });
  boundsRef.current = {
    contentWidth,
    windowHeight,
    safeTop,
    safeBottom,
    orbSize,
    dockedSide,
  };

  const minY = safeTop + 78;
  const maxY = Math.max(minY + 40, windowHeight - safeBottom - 142);
  const initialX = contentWidth - orbSize - EDGE_MARGIN;
  const initialY = maxY;

  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current;
  const currentPos = useRef({ x: initialX, y: initialY });
  const dragStart = useRef({ x: initialX, y: initialY });
  const bounceScale = useRef(new Animated.Value(1)).current;
  const panelScale = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    const id = pan.addListener((val) => {
      currentPos.current = val;
    });
    return () => pan.removeListener(id);
  }, [pan]);

  // Re-clamp orb smoothly whenever phone screen size or orientation changes
  useEffect(() => {
    const targetX =
      dockedSide === 'left' ? EDGE_MARGIN : contentWidth - orbSize - EDGE_MARGIN;
    const clampedY = Math.max(minY, Math.min(maxY, currentPos.current.y));
    Animated.spring(pan, {
      toValue: { x: targetX, y: clampedY },
      useNativeDriver: false,
      friction: 8,
      tension: 70,
    }).start();
  }, [contentWidth, windowHeight, safeTop, safeBottom, orbSize, dockedSide, minY, maxY, pan]);

  useEffect(() => {
    if (menuOpen) {
      panelScale.setValue(0.88);
      Animated.spring(panelScale, {
        toValue: 1,
        useNativeDriver: true,
        stiffness: 280,
        damping: 22,
      }).start();
    }
  }, [menuOpen, panelScale]);

  useEffect(() => {
    if (!floatingNote) return;
    const timer = setTimeout(() => {
      dismissOrenNote();
    }, 4500);
    return () => clearTimeout(timer);
  }, [floatingNote, dismissOrenNote]);

  const pulseOrb = () => {
    Animated.sequence([
      Animated.spring(bounceScale, { toValue: 1.14, useNativeDriver: false, speed: 30 }),
      Animated.spring(bounceScale, { toValue: 1, useNativeDriver: false, speed: 24 }),
    ]).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4,
      onPanResponderGrant: () => {
        dragStart.current = { ...currentPos.current };
      },
      onPanResponderMove: (_, gesture) => {
        const b = boundsRef.current;
        const loY = b.safeTop + 78;
        const hiY = Math.max(loY + 40, b.windowHeight - b.safeBottom - 142);
        const nextX = Math.max(
          EDGE_MARGIN,
          Math.min(b.contentWidth - b.orbSize - EDGE_MARGIN, dragStart.current.x + gesture.dx)
        );
        const nextY = Math.max(loY, Math.min(hiY, dragStart.current.y + gesture.dy));
        pan.setValue({ x: nextX, y: nextY });
      },
      onPanResponderRelease: (_, gesture) => {
        const moved = Math.hypot(gesture.dx, gesture.dy);
        if (moved < 8) {
          pulseOrb();
          setMenuOpen(true);
          return;
        }
        const b = boundsRef.current;
        const snapLeft = currentPos.current.x + b.orbSize / 2 < b.contentWidth / 2;
        const targetX = snapLeft ? EDGE_MARGIN : b.contentWidth - b.orbSize - EDGE_MARGIN;
        setDockedSide(snapLeft ? 'left' : 'right');

        Animated.spring(pan, {
          toValue: { x: targetX, y: currentPos.current.y },
          useNativeDriver: false,
          friction: 7,
          tension: 65,
        }).start();
      },
    })
  ).current;

  if (!settings.bolaOrenEnabled) return null;

  const lang = settings.language;
  const activeMood = floatingNote?.mood ?? defaultMood;
  const orbQuote = getOrbMenuQuote(budgetRemainingPct, lang);

  const runAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <>
      {/* Draggable Floating Orb + Note Bubble */}
      <Animated.View
        style={[
          styles.orbWrapper,
          {
            transform: [
              { translateX: pan.x },
              { translateY: pan.y },
              { scale: bounceScale },
            ],
          },
        ]}
        pointerEvents="box-none"
      >
        {/* Contextual Liquid Glass Floating Note */}
        {floatingNote && !menuOpen && (
          <Pressable
            onPress={() => {
              dismissOrenNote();
              setMenuOpen(true);
            }}
            style={[
              styles.noteAnchor,
              { width: Math.min(212, contentWidth - orbSize - 38) },
              dockedSide === 'right'
                ? { right: orbSize + 10 }
                : { left: orbSize + 10 },
            ]}
          >
            <LiquidGlass radius={18} variant="strong" contentStyle={styles.noteContent}>
              <Text style={styles.noteText} numberOfLines={3}>
                {floatingNote.text}
              </Text>
              <Pressable onPress={dismissOrenNote} hitSlop={8} style={styles.noteDismiss}>
                <X size={12} color={Colors.textMuted} />
              </Pressable>
            </LiquidGlass>
          </Pressable>
        )}

        {/* The Liquid Glass Orb */}
        <View
          {...panResponder.panHandlers}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Bola Oren"
        >
          <LiquidGlass
            tier="floating"
            radius={orbSize / 2}
            variant="orb"
            intensity={24}
            style={styles.orbShadow}
            contentStyle={{
              width: orbSize,
              height: orbSize,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KucingOren mood={activeMood} size={isSmallPhone ? 38 : 44} />
          </LiquidGlass>
        </View>
      </Animated.View>

      {/* Expanded Liquid Glass AssistiveTouch Menu (mounted only when open) */}
      {menuOpen && (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setMenuOpen(false)}
        >
          <View style={styles.modalRoot}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)}>
              {Platform.OS === 'web' && !settings.litePerformanceMode ? (
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      backgroundColor: 'rgba(42, 34, 28, 0.24)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                    } as any,
                  ]}
                />
              ) : Platform.OS === 'ios' && !settings.litePerformanceMode ? (
                <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill}>
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.glassBackdrop }]} />
                </BlurView>
              ) : (
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(43, 33, 27, 0.34)' }]} />
              )}
            </Pressable>

            <Animated.View style={[styles.panelContainer, { transform: [{ scale: panelScale }] }]}>
              <LiquidGlass
                tier="floating"
                radius={30}
                variant="strong"
                intensity={28}
                contentStyle={styles.panelContent}
              >
              {/* Top Language Pill inside Bola Oren */}
              <View style={styles.panelTopRow}>
                <Text style={styles.panelBrand}>CashMeow 🐾</Text>
                <View style={styles.langPill}>
                  <Pressable
                    onPress={() => setLanguage('id')}
                    style={[styles.langBtn, lang === 'id' && styles.langBtnActive]}
                  >
                    <Text style={[styles.langBtnText, lang === 'id' && styles.langBtnTextActive]}>ID</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setLanguage('en')}
                    style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
                  >
                    <Text style={[styles.langBtnText, lang === 'en' && styles.langBtnTextActive]}>EN</Text>
                  </Pressable>
                </View>
              </View>

              {/* Kucing Oren + Speech Bubble */}
              <View style={styles.catHeader}>
                <Pressable
                  onPress={() => {
                    const poke = getReactionQuote('poke', lang);
                    triggerOrenNote(poke.text, poke.mood);
                    setMenuOpen(false);
                  }}
                >
                  <KucingOren mood={orbQuote.mood} size={isSmallPhone ? 62 : 70} />
                </Pressable>
                <View style={styles.speechBubble}>
                  <Text style={styles.speechText}>{orbQuote.text}</Text>
                </View>
              </View>

              {/* 2x3 Liquid Glass Shortcut Grid */}
              <View style={styles.shortcutGrid}>
                <OrbShortcut
                  icon={<PenLine size={21} color={Colors.textPrimary} />}
                  label={translate(lang, 'orbQuickAdd')}
                  onPress={() => runAction(onQuickAdd)}
                />
                <OrbShortcut
                  icon={<Sparkles size={21} color={Colors.caramelText} />}
                  label={translate(lang, 'orbMagicChat')}
                  tinted
                  onPress={() => runAction(onMagicChat)}
                />
                <OrbShortcut
                  icon={<ArrowLeftRight size={21} color={Colors.textPrimary} />}
                  label={translate(lang, 'orbTransfer')}
                  onPress={() => runAction(onTransfer)}
                />
                <OrbShortcut
                  icon={<PiggyBank size={21} color={Colors.caramelText} />}
                  label={translate(lang, 'orbDepositGoal')}
                  tinted
                  onPress={() => runAction(onDepositGoal)}
                />
                <OrbShortcut
                  icon={
                    settings.hideBalance ? (
                      <Eye size={21} color={Colors.sageText} />
                    ) : (
                      <EyeOff size={21} color={Colors.textPrimary} />
                    )
                  }
                  label={translate(lang, settings.hideBalance ? 'orbShowBalance' : 'orbHideBalance')}
                  onPress={() => runAction(toggleHideBalance)}
                />
                <OrbShortcut
                  icon={<Lock size={21} color={Colors.sageText} />}
                  label={translate(lang, 'orbPinLock')}
                  onPress={() => runAction(onTriggerPin)}
                />
              </View>

              {/* Bottom Controls */}
              <View style={styles.panelFooter}>
                <Pressable onPress={() => setMenuOpen(false)} style={styles.closePill}>
                  <Text style={styles.closePillText}>{translate(lang, 'orbClose')}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    toggleBolaOren();
                  }}
                  style={styles.statusRow}
                >
                  <View style={styles.activeDot} />
                  <Text style={styles.statusText}>{translate(lang, 'orbStatusActive')}</Text>
                </Pressable>
              </View>
              </LiquidGlass>
            </Animated.View>
          </View>
        </Modal>
      )}
    </>
  );
});

function OrbShortcut({
  icon,
  label,
  tinted = false,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  tinted?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.shortcutItem,
        pressed && { opacity: 0.78, transform: [{ scale: 0.94 }] },
      ]}
    >
      <LiquidGlass
        radius={29}
        variant={tinted ? 'caramel' : 'orb'}
        intensity={30}
        contentStyle={styles.shortcutCircle}
      >
        {icon}
      </LiquidGlass>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  orbWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 50,
  },
  orbShadow: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 9,
  },
  noteAnchor: {
    position: 'absolute',
    top: -6,
    zIndex: 55,
  },
  noteContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 13,
    gap: 6,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  noteDismiss: {
    paddingTop: 2,
  },
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  panelContainer: {
    width: '100%',
    maxWidth: 336,
  },
  panelContent: {
    padding: 20,
  },
  panelTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  panelBrand: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: 'rgba(122, 109, 99, 0.14)',
    borderRadius: Radii.pill,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  langBtnActive: {
    backgroundColor: Colors.caramel,
  },
  langBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  langBtnTextActive: {
    color: Colors.white,
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glassBorderSubtle,
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  speechText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 18,
    marginBottom: 22,
  },
  shortcutItem: {
    width: '31%',
    alignItems: 'center',
    gap: 7,
  },
  shortcutCircle: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  panelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 26,
    minHeight: 42,
    justifyContent: 'center',
  },
  closePillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.caramel,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});

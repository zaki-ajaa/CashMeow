import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { BarChart3, Home, Target, Wallet } from 'lucide-react-native';
import { Colors, Radii } from '../theme/tokens';
import { LiquidGlass } from './LiquidGlass';
import { Language } from '../types/models';
import { translate } from '../i18n/translations';
import { useResponsive } from '../theme/useResponsive';

export type TabKey = 'home' | 'wallets' | 'analytics' | 'target';

export const TAB_ORDER: TabKey[] = ['home', 'wallets', 'analytics', 'target'];

interface FloatingTabBarProps {
  activeTab: TabKey;
  lang: Language;
  onSelect: (tab: TabKey) => void;
}

/**
 * High-FPS Floating Liquid Glass bottom navigation capsule.
 * Uses `tier="floating"` selective blur on the capsule + pure GPU-composited sliding
 * active lens and crisp icon bounce (zero shader gradients inside animated layers).
 */
export const FloatingTabBar = React.memo(function FloatingTabBar({
  activeTab,
  lang,
  onSelect,
}: FloatingTabBarProps) {
  const { gutter, safeBottom, isSmallPhone } = useResponsive();
  const [innerWidth, setInnerWidth] = useState(0);

  const activeIndex = TAB_ORDER.indexOf(activeTab);
  const indicatorX = useRef(new Animated.Value(0)).current;
  const iconScales = useRef(TAB_ORDER.map(() => new Animated.Value(1))).current;

  const slotWidth = innerWidth > 0 ? innerWidth / TAB_ORDER.length : 0;

  useEffect(() => {
    if (slotWidth <= 0) return;

    Animated.parallel([
      Animated.spring(indicatorX, {
        toValue: activeIndex * slotWidth,
        useNativeDriver: true,
        stiffness: 290,
        damping: 26,
        mass: 0.75,
      }),
      Animated.sequence([
        Animated.timing(iconScales[activeIndex], {
          toValue: 1.15,
          duration: 100,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(iconScales[activeIndex], {
          toValue: 1,
          useNativeDriver: true,
          stiffness: 320,
          damping: 20,
        }),
      ]),
    ]).start();
  }, [activeIndex, slotWidth, indicatorX, iconScales]);

  const tabs: { key: TabKey; label: string; Icon: typeof Home }[] = [
    { key: 'home', label: translate(lang, 'tabHome'), Icon: Home },
    { key: 'wallets', label: translate(lang, 'tabWallets'), Icon: Wallet },
    { key: 'analytics', label: translate(lang, 'tabAnalytics'), Icon: BarChart3 },
    { key: 'target', label: translate(lang, 'tabTarget'), Icon: Target },
  ];

  return (
    <View
      style={[
        styles.wrapper,
        { left: gutter, right: gutter, bottom: safeBottom },
      ]}
      pointerEvents="box-none"
    >
      <LiquidGlass
        tier="floating"
        radius={Radii.xl}
        variant="strong"
        intensity={24}
        contentStyle={styles.capsulePadding}
      >
        <View
          style={styles.capsuleRow}
          onLayout={(e) => setInnerWidth(e.nativeEvent.layout.width)}
        >
          {/* GPU-composited Sliding Liquid Glass Active Lens */}
          {slotWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingLensWrap,
                {
                  width: slotWidth,
                  transform: [{ translateX: indicatorX }],
                },
              ]}
            >
              <View style={styles.slidingLens} />
            </Animated.View>
          )}

          {tabs.map(({ key, label, Icon }, idx) => {
            const active = activeTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => onSelect(key)}
                style={[styles.tabItem, { minHeight: isSmallPhone ? 46 : 50 }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Animated.View style={{ transform: [{ scale: iconScales[idx] }] }}>
                  <Icon
                    size={isSmallPhone ? 18 : 20}
                    color={active ? Colors.caramelDark : Colors.textMuted}
                    strokeWidth={active ? 2.4 : 1.9}
                  />
                </Animated.View>
                <Text
                  style={[
                    styles.tabLabel,
                    isSmallPhone && { fontSize: 10 },
                    active && styles.tabLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </LiquidGlass>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    zIndex: 40,
  },
  capsulePadding: {
    paddingVertical: 6,
    paddingHorizontal: 7,
  },
  capsuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  slidingLensWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 2,
  },
  slidingLens: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: 'rgba(226, 157, 104, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    gap: 3,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.caramelDark,
    fontWeight: '800',
  },
});

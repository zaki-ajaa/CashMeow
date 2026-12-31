import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors, Radii } from '../theme/tokens';
import { useCashMeowStore } from '../store/useCashMeowStore';

interface LiquidGlassProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  radius?: number;
  variant?: 'default' | 'card' | 'strong' | 'caramel' | 'orb';
  /**
   * 'surface' (default): Zero-blur lightweight optical glass for scrollable cards & list items (60fps on all devices).
   * 'floating': Selective hardware blur reserved strictly for the 2-3 floating overlays (Tab Capsule, Bola Oren, Modal Panel).
   */
  tier?: 'surface' | 'floating';
}

/**
 * Performance-optimized Liquid Glass component.
 * Uses selective real backdrop blur ONLY on `tier="floating"` overlays (and disables
 * even those when Lite Performance Mode is enabled), while giving scrolling cards a crisp
 * optical glass look via translucent warm tint + specular top rim at zero GPU blur cost.
 */
export const LiquidGlass = React.memo(function LiquidGlass({
  children,
  style,
  contentStyle,
  intensity = 22,
  radius = Radii.lg,
  variant = 'default',
  tier = 'surface',
}: LiquidGlassProps) {
  const liteMode = useCashMeowStore((s) => s.settings.litePerformanceMode);
  // On Android, live BlurView screen-capture stalls scroll/gesture FPS on many devices.
  // Use ultra-fast optical Liquid Glass on Android, native UIBlurEffect on iOS, and backdrop-filter on Web.
  const useRealBlur = tier === 'floating' && !liteMode && Platform.OS !== 'android';

  const fillColor =
    variant === 'strong'
      ? useRealBlur
        ? 'rgba(255, 252, 248, 0.74)'
        : 'rgba(255, 252, 248, 0.92)'
      : variant === 'caramel'
      ? useRealBlur
        ? 'rgba(246, 222, 200, 0.66)'
        : 'rgba(249, 232, 216, 0.86)'
      : variant === 'orb'
      ? useRealBlur
        ? 'rgba(255, 252, 248, 0.70)'
        : 'rgba(255, 252, 248, 0.88)'
      : variant === 'card'
      ? 'rgba(255, 252, 248, 0.76)'
      : 'rgba(255, 251, 246, 0.72)';

  const webStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          ...(useRealBlur
            ? {
                backdropFilter: 'blur(14px) saturate(140%)',
                WebkitBackdropFilter: 'blur(14px) saturate(140%)',
              }
            : {}),
          boxShadow:
            tier === 'floating'
              ? 'inset 0 1.5px 1px rgba(255,255,255,0.95), 0 8px 20px rgba(124,90,62,0.14)'
              : 'inset 0 1px 0 rgba(255,255,255,0.92), 0 4px 12px rgba(124,90,62,0.07)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View
      style={[
        tier === 'floating' ? styles.floatingShadow : styles.surfaceShadow,
        { borderRadius: radius },
        style,
      ]}
    >
      <View
        style={[
          styles.clipContainer,
          {
            borderRadius: radius,
            backgroundColor: fillColor,
            borderColor:
              tier === 'floating'
                ? 'rgba(255, 255, 255, 0.94)'
                : Colors.cardBorder,
            borderTopColor: 'rgba(255, 255, 255, 0.98)',
          },
          webStyle,
        ]}
      >
        {useRealBlur && Platform.OS !== 'web' && (
          <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFill} />
        )}

        {/* Lightweight top specular sheen (single plain View, zero gradient shader cost) */}
        <View
          pointerEvents="none"
          style={[
            styles.topSheen,
            {
              borderTopLeftRadius: radius,
              borderTopRightRadius: radius,
            },
          ]}
        />

        <View style={contentStyle}>{children}</View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  surfaceShadow: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  floatingShadow: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  clipContainer: {
    overflow: 'hidden',
    borderWidth: 1.2,
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
  },
});

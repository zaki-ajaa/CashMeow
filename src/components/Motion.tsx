import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';

/**
 * Apple-style tactile spring button wrapper.
 * Scales down smoothly on touch and rebounds with crisp spring physics.
 */
interface SpringPressableProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
}

export const SpringPressable = React.memo(function SpringPressable({
  children,
  style,
  containerStyle,
  scaleTo = 0.965,
  onPressIn,
  onPressOut,
  ...rest
}: SpringPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn: PressableProps['onPressIn'] = (e) => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      stiffness: 420,
      damping: 26,
      mass: 0.7,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = (e) => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      stiffness: 340,
      damping: 18,
      mass: 0.8,
    }).start();
    onPressOut?.(e);
  };

  return (
    <Pressable style={containerStyle} onPressIn={handlePressIn} onPressOut={handlePressOut} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
});

/**
 * Smooth Apple-style staggered GPU entrance (opacity + gentle vertical glide).
 */
export const FadeSlideIn = React.memo(function FadeSlideIn({
  children,
  delay = 0,
  offsetY = 14,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offsetY)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        delay: Math.min(delay, 120),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        delay: Math.min(delay, 120),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
});

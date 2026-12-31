import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/tokens';
import { KucingOren } from './KucingOren';
import { Language } from '../types/models';
import { translate } from '../i18n/translations';

interface SplashIntroProps {
  lang: Language;
  onFinish: () => void;
}

/**
 * Apple-style fluid launch splash animation for CashMeow.
 * Kucing Oren springs into view with a playful bounce, title glides up,
 * then the entire layer smoothly scales & dissolves into the app.
 */
export function SplashIntro({ lang, onFinish }: SplashIntroProps) {
  const catScale = useRef(new Animated.Value(0.55)).current;
  const catRotate = useRef(new Animated.Value(-8)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(16)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const overlayScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const seq = Animated.sequence([
      Animated.parallel([
        Animated.spring(catScale, {
          toValue: 1,
          stiffness: 240,
          damping: 14,
          mass: 0.85,
          useNativeDriver: true,
        }),
        Animated.spring(catRotate, {
          toValue: 0,
          stiffness: 200,
          damping: 13,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 340,
          delay: 140,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(textY, {
          toValue: 0,
          delay: 140,
          stiffness: 220,
          damping: 22,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(420),
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 300,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(overlayScale, {
          toValue: 1.06,
          duration: 300,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => seq.stop();
  }, [catRotate, catScale, onFinish, overlayOpacity, overlayScale, textOpacity, textY]);

  const spin = catRotate.interpolate({
    inputRange: [-10, 10],
    outputRange: ['-10deg', '10deg'],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: overlayOpacity,
          transform: [{ scale: overlayScale }],
        },
      ]}
      pointerEvents="auto"
    >
      <LinearGradient
        colors={['#FFF4E6', '#FDE5CC', '#FAF0E2']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[
          styles.badgeCircle,
          { transform: [{ scale: catScale }, { rotate: spin }] },
        ]}
      >
        <KucingOren mood="wink" size={96} />
      </Animated.View>

      <Animated.View
        style={[
          styles.textWrap,
          { opacity: textOpacity, transform: [{ translateY: textY }] },
        ]}
      >
        <Text style={styles.brand}>CashMeow</Text>
        <Text style={styles.tagline}>{translate(lang, 'tagline')}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  badgeCircle: {
    width: 136,
    height: 136,
    borderRadius: 42,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 2.5,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  textWrap: {
    alignItems: 'center',
    marginTop: 18,
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 5,
    textAlign: 'center',
  },
});

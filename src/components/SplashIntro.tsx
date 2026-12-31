import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radii } from '../theme/tokens';
import { PawWatermark } from './KucingOren';
import { Language } from '../types/models';
import { translate } from '../i18n/translations';

interface SplashIntroProps {
  lang: Language;
  onFinish: () => void;
}

/**
 * Lively, Apple-smooth CashMeow launch loading screen.
 * Features pulsing halo ring, Kucing Oren spring bounce, feature pills,
 * animated loading bar, and crisp scale-dissolve transition into Home.
 */
export function SplashIntro({ lang, onFinish }: SplashIntroProps) {
  const catScale = useRef(new Animated.Value(0.6)).current;
  const catRotate = useRef(new Animated.Value(-8)).current;
  const ringScale = useRef(new Animated.Value(0.85)).current;
  const ringOpacity = useRef(new Animated.Value(0.6)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textY = useRef(new Animated.Value(16)).current;
  const barProgress = useRef(new Animated.Value(0)).current;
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
        Animated.timing(ringScale, {
          toValue: 1.28,
          duration: 760,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 760,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 300,
          delay: 110,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(textY, {
          toValue: 0,
          delay: 110,
          stiffness: 230,
          damping: 22,
          useNativeDriver: true,
        }),
        Animated.timing(barProgress, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(140),
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 260,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(overlayScale, {
          toValue: 1.04,
          duration: 260,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => seq.stop();
  }, [
    barProgress,
    catRotate,
    catScale,
    onFinish,
    overlayOpacity,
    overlayScale,
    ringOpacity,
    ringScale,
    textOpacity,
    textY,
  ]);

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
        colors={['#FFF5E8', '#FDE3C6', '#F8EAD8']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative Soft Corner Glows & Paw Prints */}
      <View style={styles.decorTopRight} pointerEvents="none" />
      <View style={styles.decorBottomLeft} pointerEvents="none" />
      <View style={styles.pawDeco1} pointerEvents="none">
        <PawWatermark size={44} color="rgba(232, 122, 53, 0.13)" />
      </View>
      <View style={styles.pawDeco2} pointerEvents="none">
        <PawWatermark size={34} color="rgba(46, 168, 120, 0.13)" />
      </View>

      {/* Center Mascot with Pulsing Halo */}
      <View style={styles.centerStage}>
        <Animated.View
          style={[
            styles.haloRing,
            {
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.badgeCircle,
            { transform: [{ scale: catScale }, { rotate: spin }] },
          ]}
        >
          <Image
            source={require('../../assets/icon.png')}
            style={{ width: 126, height: 126, borderRadius: 36 }}
            resizeMode="cover"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.textWrap,
            { opacity: textOpacity, transform: [{ translateY: textY }] },
          ]}
        >
          <Text style={styles.brand}>CashMeow</Text>
          <Text style={styles.tagline}>{translate(lang, 'tagline')}</Text>

          {/* Feature Highlight Chips */}
          <View style={styles.pillRow}>
            <View style={[styles.chip, { backgroundColor: Colors.caramelSoft }]}>
              <Text style={[styles.chipText, { color: Colors.caramelDark }]}>✨ Magic Input</Text>
            </View>
            <View style={[styles.chip, { backgroundColor: Colors.sageSoft }]}>
              <Text style={[styles.chipText, { color: Colors.sageText }]}>🐱 Bola Oren</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Bottom Smooth Loading Bar */}
      <Animated.View style={[styles.loaderFooter, { opacity: textOpacity }]}>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                transform: [{ scaleX: barProgress }],
              },
            ]}
          />
        </View>
        <Text style={styles.loadingCaption}>{translate(lang, 'splashLoading')}</Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    paddingVertical: 72,
  },
  decorTopRight: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    top: -70,
    right: -60,
    backgroundColor: 'rgba(232, 122, 53, 0.16)',
  },
  decorBottomLeft: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    bottom: -60,
    left: -70,
    backgroundColor: 'rgba(46, 168, 120, 0.13)',
  },
  pawDeco1: {
    position: 'absolute',
    top: 105,
    right: 36,
  },
  pawDeco2: {
    position: 'absolute',
    bottom: 140,
    left: 34,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: 152,
    height: 152,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: Colors.caramel,
  },
  badgeCircle: {
    width: 138,
    height: 138,
    borderRadius: 42,
    backgroundColor: Colors.white,
    borderWidth: 2.8,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  textWrap: {
    alignItems: 'center',
    marginTop: 20,
  },
  brand: {
    fontSize: 32,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.6,
  },
  tagline: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 5,
    textAlign: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  chip: {
    borderRadius: Radii.pill,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  chipText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  loaderFooter: {
    width: '100%',
    maxWidth: 220,
    alignItems: 'center',
    gap: 8,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(232, 122, 53, 0.2)',
    overflow: 'hidden',
  },
  progressBar: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.caramel,
  },
  loadingCaption: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textMuted,
  },
});

import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import Svg, { Path } from 'react-native-svg';
import { Delete, ExternalLink, Fingerprint, ShieldCheck, X } from 'lucide-react-native';
import { Colors, Radii } from '../theme/tokens';
import { useResponsive } from '../theme/useResponsive';
import { KucingOren } from './KucingOren';
import { LiquidGlass } from './LiquidGlass';
import { AmbientBackdrop } from './AmbientBackdrop';
import { FadeSlideIn, SpringPressable } from './Motion';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';
import { getStandaloneSignInUrl, isEmbeddedIframe } from '../services/firebase';

export function GoogleMark({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
    </Svg>
  );
}

interface GoogleAuthContentProps {
  onClose?: () => void;
}

function GoogleAuthContent({ onClose }: GoogleAuthContentProps) {
  const { safeTop, safeBottom, gutter, contentWidth } = useResponsive();
  const settings = useCashMeowStore((s) => s.settings);
  const authBusy = useCashMeowStore((s) => s.authBusy);
  const authError = useCashMeowStore((s) => s.authError);
  const standaloneBrowserUrl = useCashMeowStore((s) => s.standaloneBrowserUrl);
  const setLanguage = useCashMeowStore((s) => s.setLanguage);
  const signInWithGoogleAccount = useCashMeowStore((s) => s.signInWithGoogleAccount);

  const lang = settings.language;
  const embedded = Platform.OS === 'web' && isEmbeddedIframe();
  const resolvedStandaloneUrl = standaloneBrowserUrl || (embedded ? getStandaloneSignInUrl() : '');

  return (
    <View style={styles.authOuter}>
      <View style={[styles.authRoot, { width: Platform.OS === 'web' ? contentWidth : '100%' }]}>
        <AmbientBackdrop />
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: safeTop + 14,
            paddingBottom: safeBottom + 24,
            paddingHorizontal: gutter + 4,
            justifyContent: 'space-between',
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar */}
          <View style={styles.authTopRow}>
            <View style={styles.brandChip}>
              <Text style={styles.authBrand}>CashMeow</Text>
            </View>
            <View style={styles.topRightRow}>
              <View style={styles.langSwitch}>
                <Pressable
                  onPress={() => setLanguage('id')}
                  style={[styles.langBtn, lang === 'id' && styles.langBtnActive]}
                >
                  <Text style={[styles.langText, lang === 'id' && styles.langTextActive]}>ID</Text>
                </Pressable>
                <Pressable
                  onPress={() => setLanguage('en')}
                  style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
                >
                  <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>EN</Text>
                </Pressable>
              </View>
              {onClose && (
                <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
                  <X size={18} color={Colors.textSecondary} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Hero Mascot */}
          <FadeSlideIn delay={30} offsetY={12} style={styles.heroCenter}>
            <View style={styles.heroBadge}>
              <Image
                source={require('../../assets/icon.png')}
                style={{ width: 102, height: 102, borderRadius: 30 }}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.heroTitle}>{translate(lang, 'authWelcome')}</Text>
            <Text style={styles.heroSubtitle}>{translate(lang, 'authSubtitle')}</Text>
          </FadeSlideIn>

          {/* Pure Passwordless Google Sign-In Card */}
          <FadeSlideIn delay={80} offsetY={14}>
            <LiquidGlass radius={Radii.lg} variant="strong" contentStyle={styles.authCard}>
              <SpringPressable
                onPress={() => void signInWithGoogleAccount()}
                style={styles.googleBtn}
              >
                {authBusy ? (
                  <ActivityIndicator size="small" color={Colors.caramel} />
                ) : (
                  <GoogleMark size={22} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.googleBtnTitle}>
                    {authBusy
                      ? translate(lang, 'authSigningIn')
                      : translate(lang, 'authGoogleCta')}
                  </Text>
                  <Text style={styles.googleBtnSub}>{translate(lang, 'authGoogleSub')}</Text>
                </View>
              </SpringPressable>

              {!!authError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{authError}</Text>
                </View>
              )}

              {!!resolvedStandaloneUrl && (
                <View style={styles.browserFallbackWrap}>
                  <Text style={styles.browserFallbackNote}>
                    {translate(lang, 'authOpenBrowserNote')}
                  </Text>
                  {Platform.OS === 'web' ? (
                    <Pressable
                      onPress={() => {
                        if (typeof window !== 'undefined') {
                          window.open(resolvedStandaloneUrl, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      accessibilityRole="link"
                      style={styles.openBrowserBtn}
                    >
                      <ExternalLink size={15} color={Colors.white} />
                      <Text style={styles.openBrowserText}>
                        {translate(lang, 'authOpenBrowserCta')}
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => void Linking.openURL(resolvedStandaloneUrl)}
                      style={styles.openBrowserBtn}
                    >
                      <ExternalLink size={15} color={Colors.white} />
                      <Text style={styles.openBrowserText}>
                        {translate(lang, 'authOpenBrowserCta')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </LiquidGlass>
          </FadeSlideIn>

          <View style={styles.localBadge}>
            <ShieldCheck size={16} color={Colors.sageText} />
            <Text style={styles.localNote}>{translate(lang, 'authLocalNote')}</Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export function GoogleAuthScreen() {
  return <GoogleAuthContent />;
}

interface GoogleAuthModalProps {
  visible: boolean;
  onClose: () => void;
}

export function GoogleAuthModal({ visible, onClose }: GoogleAuthModalProps) {
  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <GoogleAuthContent onClose={onClose} />
    </Modal>
  );
}

interface PinLockModalProps {
  visible: boolean;
  mode: 'unlock' | 'setup';
  onClose?: () => void;
  onCompleteSetup?: (pin: string) => void;
}

export function PinLockModal({
  visible,
  mode,
  onClose,
  onCompleteSetup,
}: PinLockModalProps) {
  const { safeTop, safeBottom } = useResponsive();
  const settings = useCashMeowStore((s) => s.settings);
  const unlockApp = useCashMeowStore((s) => s.unlockApp);
  const unlockByBiometric = useCashMeowStore((s) => s.unlockByBiometric);

  const lang = settings.language;
  const hasPin = settings.pinEnabled && settings.pinCode.length === 4;
  const canUseBiometric = mode === 'unlock' && Platform.OS !== 'web';

  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const shakeX = useRef(new Animated.Value(0)).current;
  const autoPromptedRef = useRef(false);

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -7, duration: 50, useNativeDriver: true }),
      Animated.spring(shakeX, { toValue: 0, stiffness: 360, damping: 18, useNativeDriver: true }),
    ]).start();
  };

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError('');

    if (next.length === 4) {
      if (mode === 'setup') {
        onCompleteSetup?.(next);
        setDigits('');
      } else {
        const ok = unlockApp(next);
        if (ok) {
          setDigits('');
          onClose?.();
        } else {
          setError(translate(lang, 'pinWrong'));
          triggerShake();
          setTimeout(() => setDigits(''), 350);
        }
      }
    }
  };

  const handleBiometric = React.useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !enrolled) {
        setError(translate(lang, 'biometricUnavailable'));
        return;
      }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: translate(lang, 'pinUseBiometric'),
        fallbackLabel: translate(lang, 'pinEnterTitle'),
      });
      if (res.success) {
        unlockByBiometric();
        onClose?.();
      }
    } catch {
      // ignore cancelled prompt
    }
  }, [lang, onClose, unlockByBiometric]);

  React.useEffect(() => {
    if (visible && mode === 'unlock' && settings.biometricEnabled && !autoPromptedRef.current) {
      autoPromptedRef.current = true;
      const timer = setTimeout(() => {
        void handleBiometric();
      }, 250);
      return () => clearTimeout(timer);
    }
    if (!visible) {
      autoPromptedRef.current = false;
      setDigits('');
      setError('');
    }
  }, [visible, mode, settings.biometricEnabled, handleBiometric]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={onClose}>
      <View style={[styles.pinRoot, { paddingTop: safeTop, paddingBottom: safeBottom }]}>
        <AmbientBackdrop />
        <View style={styles.pinInner}>
          <KucingOren mood={error ? 'panic' : 'chill'} size={84} />
          <Text style={styles.pinTitle}>
            {translate(
              lang,
              mode === 'setup'
                ? 'pinSetupTitle'
                : hasPin
                ? 'pinEnterTitle'
                : 'pinUseBiometric'
            )}
          </Text>
          <Text style={styles.pinSubtitle}>{translate(lang, 'pinSubtitle')}</Text>

          {(mode === 'setup' || hasPin) && (
            <Animated.View style={[styles.dotRow, { transform: [{ translateX: shakeX }] }]}>
              {[0, 1, 2, 3].map((idx) => (
                <View
                  key={idx}
                  style={[styles.dot, idx < digits.length && styles.dotFilled]}
                />
              ))}
            </Animated.View>
          )}

          {!!error && <Text style={styles.pinError}>{error}</Text>}

          {(mode === 'setup' || hasPin) && (
            <View style={styles.keypad}>
              {keys.map((k) => {
                if (k === 'bio') {
                  return canUseBiometric ? (
                    <Pressable key={k} onPress={() => void handleBiometric()} style={styles.keyBtn}>
                      <Fingerprint size={24} color={Colors.caramelText} />
                    </Pressable>
                  ) : (
                    <View key={k} style={styles.keyBtnEmpty} />
                  );
                }
                if (k === 'del') {
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setDigits((prev) => prev.slice(0, -1))}
                      style={styles.keyBtn}
                    >
                      <Delete size={22} color={Colors.textPrimary} />
                    </Pressable>
                  );
                }
                return (
                  <Pressable
                    key={k}
                    onPress={() => handleDigit(k)}
                    style={({ pressed }) => [styles.keyBtn, pressed && styles.keyBtnPressed]}
                  >
                    <Text style={styles.keyText}>{k}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {canUseBiometric && (settings.biometricEnabled || !hasPin) && (
            <Pressable
              onPress={() => void handleBiometric()}
              style={[
                styles.openBrowserBtn,
                { marginTop: 22, paddingHorizontal: 22, paddingVertical: 13 },
              ]}
            >
              <Fingerprint size={18} color={Colors.white} />
              <Text style={styles.openBrowserText}>{translate(lang, 'pinUseBiometric')}</Text>
            </Pressable>
          )}

          {mode === 'setup' && onClose && (
            <Pressable
              onPress={() => {
                setDigits('');
                onClose();
              }}
              style={styles.pinCancelBtn}
            >
              <Text style={styles.pinCancelText}>{translate(lang, 'cancel')}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  authOuter: {
    flex: 1,
    backgroundColor: Colors.canvasDeep,
    alignItems: 'center',
  },
  authRoot: {
    flex: 1,
    backgroundColor: Colors.canvas,
    overflow: 'hidden',
  },
  authTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.white,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandChip: {
    backgroundColor: Colors.white,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    borderRadius: Radii.pill,
    paddingVertical: 6,
    paddingHorizontal: 13,
  },
  authBrand: {
    fontSize: 15.5,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    borderRadius: Radii.pill,
    padding: 3,
  },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  langBtnActive: {
    backgroundColor: Colors.caramel,
  },
  langText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  langTextActive: {
    color: Colors.white,
  },
  heroCenter: {
    alignItems: 'center',
    gap: 8,
    marginVertical: 14,
  },
  heroBadge: {
    width: 112,
    height: 112,
    borderRadius: 34,
    backgroundColor: Colors.white,
    borderWidth: 2.2,
    borderColor: Colors.caramel,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 5,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginTop: 4,
  },
  heroSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  authCard: {
    padding: 20,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1.8,
    borderColor: Colors.caramel,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 2,
  },
  googleBtnTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  googleBtnSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: Colors.roseSoft,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '700',
    color: Colors.roseText,
  },
  browserFallbackWrap: {
    marginTop: 12,
    backgroundColor: Colors.cardSoft,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  browserFallbackNote: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  openBrowserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  openBrowserText: {
    color: Colors.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryBtn: {
    marginTop: 12,
    backgroundColor: Colors.caramelSoft,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Colors.caramelDark,
    fontSize: 13.5,
    fontWeight: '800',
  },
  localBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    marginTop: 14,
  },
  localNote: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  pinRoot: {
    flex: 1,
    backgroundColor: Colors.canvas,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinInner: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  pinTitle: {
    marginTop: 12,
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  pinSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  dot: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.caramel,
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: Colors.caramel,
  },
  pinError: {
    color: Colors.roseText,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: 246,
    rowGap: 14,
    marginTop: 18,
  },
  keyBtn: {
    width: 72,
    height: 60,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1.3,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyBtnPressed: {
    backgroundColor: Colors.caramelSoft,
  },
  keyBtnEmpty: {
    width: 72,
    height: 60,
  },
  keyText: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  pinCancelBtn: {
    marginTop: 22,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  pinCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
  },
});

import React, { useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Delete, Fingerprint, ShieldCheck } from 'lucide-react-native';
import { Colors, Radii } from '../theme/tokens';
import { KucingOren } from './KucingOren';
import { LiquidGlass } from './LiquidGlass';
import { FadeSlideIn, SpringPressable } from './Motion';
import { useCashMeowStore } from '../store/useCashMeowStore';
import { translate } from '../i18n/translations';

export function LocalAuthScreen() {
  const settings = useCashMeowStore((s) => s.settings);
  const setLanguage = useCashMeowStore((s) => s.setLanguage);
  const signInLocal = useCashMeowStore((s) => s.signInLocal);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const lang = settings.language;

  return (
    <SafeAreaView style={styles.authRoot}>
      <View style={styles.authInner}>
        <View style={styles.authTopRow}>
          <Text style={styles.authBrand}>CashMeow 🐾</Text>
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
        </View>

        <FadeSlideIn delay={40} offsetY={16} style={styles.heroCenter}>
          <LiquidGlass radius={52} variant="orb" contentStyle={styles.heroOrb}>
            <KucingOren mood="wink" size={78} />
          </LiquidGlass>
          <Text style={styles.heroTitle}>{translate(lang, 'authWelcome')}</Text>
          <Text style={styles.heroSubtitle}>{translate(lang, 'authSubtitle')}</Text>
        </FadeSlideIn>

        <FadeSlideIn delay={120} offsetY={20}>
          <LiquidGlass radius={Radii.lg} variant="strong" contentStyle={styles.authCard}>
            <Text style={styles.inputLabel}>{translate(lang, 'authNameLabel')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={translate(lang, 'authNamePlaceholder')}
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={[styles.inputLabel, { marginTop: 14 }]}>
              {translate(lang, 'authEmailLabel')}
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={translate(lang, 'authEmailPlaceholder')}
              placeholderTextColor={Colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <SpringPressable
              onPress={() => void signInLocal(name || 'Raka', email, false)}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{translate(lang, 'authStartCta')}</Text>
            </SpringPressable>

            <SpringPressable
              onPress={() => void signInLocal(name || 'Raka', email, true)}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>{translate(lang, 'authDemoCta')}</Text>
            </SpringPressable>
          </LiquidGlass>
        </FadeSlideIn>

        <View style={styles.localBadge}>
          <ShieldCheck size={15} color={Colors.sageText} />
          <Text style={styles.localNote}>{translate(lang, 'authLocalNote')}</Text>
        </View>
      </View>
    </SafeAreaView>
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
  const lang = useCashMeowStore((s) => s.settings.language);
  const unlockApp = useCashMeowStore((s) => s.unlockApp);
  const unlockByBiometric = useCashMeowStore((s) => s.unlockByBiometric);

  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const shakeX = useRef(new Animated.Value(0)).current;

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

  const handleBiometric = async () => {
    if (Platform.OS === 'web') return;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) return;
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: translate(lang, 'pinEnterTitle'),
      });
      if (res.success) {
        unlockByBiometric();
        onClose?.();
      }
    } catch {
      // ignore
    }
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <SafeAreaView style={styles.pinRoot}>
        <View style={styles.pinInner}>
          <KucingOren mood={error ? 'panic' : 'chill'} size={84} />
          <Text style={styles.pinTitle}>
            {translate(lang, mode === 'setup' ? 'pinSetupTitle' : 'pinEnterTitle')}
          </Text>
          <Text style={styles.pinSubtitle}>{translate(lang, 'pinSubtitle')}</Text>

          <Animated.View style={[styles.dotRow, { transform: [{ translateX: shakeX }] }]}>
            {[0, 1, 2, 3].map((idx) => (
              <View
                key={idx}
                style={[styles.dot, idx < digits.length && styles.dotFilled]}
              />
            ))}
          </Animated.View>

          {!!error && <Text style={styles.pinError}>{error}</Text>}

          <View style={styles.keypad}>
            {keys.map((k) => {
              if (k === 'bio') {
                return mode === 'unlock' && Platform.OS !== 'web' ? (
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
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  authRoot: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  authInner: {
    flex: 1,
    paddingHorizontal: 22,
    paddingVertical: 18,
    justifyContent: 'space-between',
    maxWidth: 430,
    width: '100%',
    alignSelf: 'center',
  },
  authTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authBrand: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: Colors.cardSoft,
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
    fontWeight: '700',
    color: Colors.textMuted,
  },
  langTextActive: {
    color: Colors.white,
  },
  heroCenter: {
    alignItems: 'center',
    gap: 10,
    marginVertical: 14,
  },
  heroOrb: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  authCard: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: Colors.caramel,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: Colors.caramelSoft,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: Colors.caramelText,
    fontSize: 14,
    fontWeight: '700',
  },
  localBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingBottom: 6,
  },
  localNote: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16.5,
    color: Colors.textMuted,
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
    fontWeight: '800',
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
    fontWeight: '600',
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
    borderWidth: 1,
    borderColor: Colors.divider,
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
    fontWeight: '700',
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

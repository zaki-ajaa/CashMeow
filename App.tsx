import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Colors, Radii } from './src/theme/tokens';
import { useResponsive } from './src/theme/useResponsive';
import { useCashMeowStore } from './src/store/useCashMeowStore';
import { FloatingTabBar, TAB_ORDER, TabKey } from './src/components/FloatingTabBar';
import { AmbientBackdrop } from './src/components/AmbientBackdrop';
import { BolaOren } from './src/components/BolaOren';
import { SplashIntro } from './src/components/SplashIntro';
import { GoogleAuthModal, GoogleAuthScreen, PinLockModal } from './src/components/AuthAndPin';
import { HomeScreen } from './src/screens/HomeScreen';
import { WalletsScreen } from './src/screens/WalletsScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { TargetSettingsScreen } from './src/screens/TargetSettingsScreen';
import { QuickEntryModal } from './src/screens/QuickEntryModal';
import { getMonthKey } from './src/utils/format';
import { computeOrenMood } from './src/data/orenQuotes';
import { translate } from './src/i18n/translations';

export default function App() {
  return (
    <SafeAreaProvider>
      <CashMeowAppShell />
    </SafeAreaProvider>
  );
}

function CashMeowAppShell() {
  const { contentWidth, safeTop, safeBottom, isTablet } = useResponsive();
  const hydrated = useCashMeowStore((s) => s.hydrated);
  const locked = useCashMeowStore((s) => s.locked);
  const user = useCashMeowStore((s) => s.user);
  const isAuthenticated = useCashMeowStore((s) => s.isAuthenticated);
  const authModalOpen = useCashMeowStore((s) => s.authModalOpen);
  const closeAuthModal = useCashMeowStore((s) => s.closeAuthModal);
  const transactions = useCashMeowStore((s) => s.transactions);
  const language = useCashMeowStore((s) => s.settings.language);
  const monthlyBudgetTotal = useCashMeowStore((s) => s.settings.monthlyBudgetTotal);
  const pinEnabled = useCashMeowStore((s) => s.settings.pinEnabled);
  const pinCode = useCashMeowStore((s) => s.settings.pinCode);
  const hydrate = useCashMeowStore((s) => s.hydrate);
  const enablePin = useCashMeowStore((s) => s.enablePin);
  const lockApp = useCashMeowStore((s) => s.lockApp);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [visitedTabs, setVisitedTabs] = useState<Record<TabKey, boolean>>({
    home: true,
    wallets: false,
    analytics: false,
    target: false,
  });

  const [quickEntryOpen, setQuickEntryOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [quickEntryCategory, setQuickEntryCategory] = useState<string | undefined>(undefined);
  const [quickEntryMagicFocus, setQuickEntryMagicFocus] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [addWalletTrigger, setAddWalletTrigger] = useState(0);
  const [transferTrigger, setTransferTrigger] = useState(0);
  const [depositTrigger, setDepositTrigger] = useState(0);
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const pageTranslateX = useRef(new Animated.Value(0)).current;
  const pageOpacity = useRef(new Animated.Value(1)).current;
  const activeTabRef = useRef<TabKey>('home');
  const tabHistoryRef = useRef<TabKey[]>(['home']);
  const lastBackPressRef = useRef<number>(0);
  const exitToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const navigateToTab = useCallback(
    (nextTab: TabKey, pushHistory = true) => {
      if (nextTab === activeTabRef.current) return;
      const prevIdx = TAB_ORDER.indexOf(activeTabRef.current);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      const direction = nextIdx > prevIdx ? 1 : -1;
      activeTabRef.current = nextTab;

      if (pushHistory) {
        const hist = tabHistoryRef.current;
        if (nextTab === 'home') {
          tabHistoryRef.current = ['home'];
        } else if (hist[hist.length - 1] !== nextTab) {
          tabHistoryRef.current = [...hist.slice(-8), nextTab];
        }
      }

      setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
      setActiveTab(nextTab);

      pageTranslateX.setValue(direction * 22);
      pageOpacity.setValue(0.4);

      Animated.parallel([
        Animated.timing(pageTranslateX, {
          toValue: 0,
          duration: 175,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pageOpacity, {
          toValue: 1,
          duration: 155,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    },
    [pageTranslateX, pageOpacity]
  );

  const handleSelectTab = useCallback(
    (nextTab: TabKey) => navigateToTab(nextTab, true),
    [navigateToTab]
  );

  // Android Hardware / Gesture Back Handler:
  // 1) Close open modals first
  // 2) Step back through tab history until landing on 'home' (Beranda)
  // 3) On 'home', require double-back within 2 seconds with a friendly toast
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (quickEntryOpen) {
        setQuickEntryOpen(false);
        return true;
      }
      if (pinSetupOpen) {
        setPinSetupOpen(false);
        return true;
      }
      if (locked || !user) {
        return false;
      }

      const hist = tabHistoryRef.current;
      if (hist.length > 1) {
        hist.pop();
        const prevTab = hist[hist.length - 1] ?? 'home';
        navigateToTab(prevTab, false);
        return true;
      }

      if (activeTabRef.current !== 'home') {
        tabHistoryRef.current = ['home'];
        navigateToTab('home', false);
        return true;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
        setExitToastVisible(false);
        BackHandler.exitApp();
        return true;
      }

      lastBackPressRef.current = now;
      setExitToastVisible(true);
      if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
      exitToastTimerRef.current = setTimeout(() => {
        setExitToastVisible(false);
      }, 2000);
      return true;
    });

    return () => {
      sub.remove();
      if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
    };
  }, [locked, navigateToTab, pinSetupOpen, quickEntryOpen, user]);

  const { remainingPct, defaultMood } = useMemo(() => {
    const currentMonth = getMonthKey();
    let spend = 0;
    let inc = 0;
    for (const t of transactions) {
      if (getMonthKey(new Date(t.date)) !== currentMonth) continue;
      if (t.type === 'expense') spend += t.amount;
      else if (t.type === 'income') inc += t.amount;
    }
    const total = Math.max(1, monthlyBudgetTotal);
    const usedPct = Math.round((spend / total) * 100);
    const remPct = Math.max(0, Math.min(100, 100 - usedPct));
    return {
      remainingPct: remPct,
      defaultMood: computeOrenMood(usedPct, inc >= spend),
    };
  }, [transactions, monthlyBudgetTotal]);

  const openQuickEntry = useCallback(
    (preset?: { categoryId?: string; focusMagic?: boolean }) => {
      setQuickEntryCategory(preset?.categoryId);
      setQuickEntryMagicFocus(Boolean(preset?.focusMagic));
      setQuickEntryOpen(true);
    },
    []
  );

  const openTransfer = useCallback(() => {
    handleSelectTab('wallets');
    setTransferTrigger((n) => n + 1);
  }, [handleSelectTab]);

  const openAddWallet = useCallback(() => {
    handleSelectTab('wallets');
    setAddWalletTrigger((n) => n + 1);
  }, [handleSelectTab]);

  const openDepositGoal = useCallback(() => {
    handleSelectTab('target');
    setDepositTrigger((n) => n + 1);
  }, [handleSelectTab]);

  const biometricEnabled = useCashMeowStore((s) => s.settings.biometricEnabled);
  const handlePinShortcut = useCallback(() => {
    if ((pinEnabled && pinCode.length === 4) || biometricEnabled) {
      lockApp();
    } else {
      setPinSetupOpen(true);
    }
  }, [pinEnabled, pinCode, biometricEnabled, lockApp]);

  const openQuickAddBlank = useCallback(() => openQuickEntry(), [openQuickEntry]);
  const openMagicChat = useCallback(() => openQuickEntry({ focusMagic: true }), [openQuickEntry]);
  const closeQuickEntry = useCallback(() => setQuickEntryOpen(false), []);
  const requestPinSetup = useCallback(() => setPinSetupOpen(true), []);

  if (!hydrated) {
    return (
      <View style={styles.loadingWrap}>
        <AmbientBackdrop />
        <ActivityIndicator size="large" color={Colors.caramel} />
      </View>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <>
        <StatusBar style="dark" />
        <GoogleAuthScreen />
        {showSplash && (
          <SplashIntro lang={language} onFinish={() => setShowSplash(false)} />
        )}
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <View style={styles.outerShell}>
        <View
          style={[
            styles.appFrame,
            {
              width: Platform.OS === 'web' || isTablet ? contentWidth : '100%',
              paddingTop: safeTop,
            },
            Platform.OS === 'web' && isTablet && styles.desktopFrameShadow,
          ]}
        >
          <AmbientBackdrop />

          <Animated.View
            style={[
              styles.pageContainer,
              {
                opacity: pageOpacity,
                transform: [{ translateX: pageTranslateX }],
              },
            ]}
          >
            {visitedTabs.home && (
              <View style={[styles.tabPane, activeTab !== 'home' && styles.tabHidden]}>
                <HomeScreen
                  onNavigate={handleSelectTab}
                  onOpenQuickEntry={openQuickEntry}
                  onOpenTransfer={openTransfer}
                  onOpenAddWallet={openAddWallet}
                />
              </View>
            )}
            {visitedTabs.wallets && (
              <View style={[styles.tabPane, activeTab !== 'wallets' && styles.tabHidden]}>
                <WalletsScreen
                  openAddTrigger={addWalletTrigger}
                  openTransferTrigger={transferTrigger}
                  onQuickLog={openQuickAddBlank}
                />
              </View>
            )}
            {visitedTabs.analytics && (
              <View style={[styles.tabPane, activeTab !== 'analytics' && styles.tabHidden]}>
                <AnalyticsScreen />
              </View>
            )}
            {visitedTabs.target && (
              <View style={[styles.tabPane, activeTab !== 'target' && styles.tabHidden]}>
                <TargetSettingsScreen
                  openDepositTrigger={depositTrigger}
                  onRequestPinSetup={requestPinSetup}
                />
              </View>
            )}
          </Animated.View>

          <FloatingTabBar
            activeTab={activeTab}
            lang={language}
            onSelect={handleSelectTab}
          />

          <BolaOren
            budgetRemainingPct={remainingPct}
            defaultMood={defaultMood}
            onQuickAdd={openQuickAddBlank}
            onMagicChat={openMagicChat}
            onTransfer={openTransfer}
            onDepositGoal={openDepositGoal}
            onTriggerPin={handlePinShortcut}
          />

          {/* Double-Back-to-Exit Toast */}
          {exitToastVisible && (
            <View
              pointerEvents="none"
              style={[styles.exitToastWrap, { bottom: safeBottom + 86 }]}
            >
              <View style={styles.exitToast}>
                <Text style={styles.exitToastText}>
                  {translate(language, 'backAgainToExit')}
                </Text>
              </View>
            </View>
          )}

          {quickEntryOpen && (
            <QuickEntryModal
              visible={quickEntryOpen}
              initialCategoryId={quickEntryCategory}
              autoFocusMagic={quickEntryMagicFocus}
              onClose={closeQuickEntry}
            />
          )}

          {locked && <PinLockModal visible={locked} mode="unlock" />}
          {pinSetupOpen && (
            <PinLockModal
              visible={pinSetupOpen}
              mode="setup"
              onClose={() => setPinSetupOpen(false)}
              onCompleteSetup={(pin) => {
                enablePin(pin);
                setPinSetupOpen(false);
              }}
            />
          )}

          {authModalOpen && (
            <GoogleAuthModal visible={authModalOpen} onClose={closeAuthModal} />
          )}

          {showSplash && (
            <SplashIntro lang={language} onFinish={() => setShowSplash(false)} />
          )}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: Colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerShell: {
    flex: 1,
    backgroundColor: Colors.canvasDeep,
    alignItems: 'center',
  },
  appFrame: {
    flex: 1,
    backgroundColor: Colors.canvas,
    position: 'relative',
    overflow: 'hidden',
  },
  desktopFrameShadow: {
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
  },
  pageContainer: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  tabHidden: {
    display: 'none',
  },
  exitToastWrap: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
    zIndex: 80,
  },
  exitToast: {
    backgroundColor: 'rgba(43, 33, 27, 0.92)',
    borderRadius: Radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: Colors.shadowWarm,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 8,
  },
  exitToastText: {
    color: Colors.white,
    fontSize: 12.5,
    fontWeight: '700',
  },
});

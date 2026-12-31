import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Colors } from './src/theme/tokens';
import { useResponsive } from './src/theme/useResponsive';
import { useCashMeowStore } from './src/store/useCashMeowStore';
import { FloatingTabBar, TAB_ORDER, TabKey } from './src/components/FloatingTabBar';
import { AmbientBackdrop } from './src/components/AmbientBackdrop';
import { BolaOren } from './src/components/BolaOren';
import { SplashIntro } from './src/components/SplashIntro';
import { LocalAuthScreen, PinLockModal } from './src/components/AuthAndPin';
import { HomeScreen } from './src/screens/HomeScreen';
import { WalletsScreen } from './src/screens/WalletsScreen';
import { AnalyticsScreen } from './src/screens/AnalyticsScreen';
import { TargetSettingsScreen } from './src/screens/TargetSettingsScreen';
import { QuickEntryModal } from './src/screens/QuickEntryModal';
import { getMonthKey } from './src/utils/format';
import { computeOrenMood } from './src/data/orenQuotes';

export default function App() {
  return (
    <SafeAreaProvider>
      <CashMeowAppShell />
    </SafeAreaProvider>
  );
}

function CashMeowAppShell() {
  const { contentWidth, safeTop, isTablet } = useResponsive();
  const hydrated = useCashMeowStore((s) => s.hydrated);
  const locked = useCashMeowStore((s) => s.locked);
  const user = useCashMeowStore((s) => s.user);
  const transactions = useCashMeowStore((s) => s.transactions);
  const language = useCashMeowStore((s) => s.settings.language);
  const monthlyBudgetTotal = useCashMeowStore((s) => s.settings.monthlyBudgetTotal);
  const pinEnabled = useCashMeowStore((s) => s.settings.pinEnabled);
  const pinCode = useCashMeowStore((s) => s.settings.pinCode);
  const hydrate = useCashMeowStore((s) => s.hydrate);
  const enablePin = useCashMeowStore((s) => s.enablePin);
  const lockApp = useCashMeowStore((s) => s.lockApp);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  // Lazy-mount tabs on first visit and keep them alive so tab switches have ZERO mount jank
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

  // Pure GPU-only slide + fade transition (no scale -> zero text rasterization jank)
  const pageTranslateX = useRef(new Animated.Value(0)).current;
  const pageOpacity = useRef(new Animated.Value(1)).current;
  const activeTabRef = useRef<TabKey>('home');

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const handleSelectTab = useCallback(
    (nextTab: TabKey) => {
      if (nextTab === activeTabRef.current) return;
      const prevIdx = TAB_ORDER.indexOf(activeTabRef.current);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      const direction = nextIdx > prevIdx ? 1 : -1;
      activeTabRef.current = nextTab;

      setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
      setActiveTab(nextTab);

      pageTranslateX.setValue(direction * 24);
      pageOpacity.setValue(0.35);

      Animated.parallel([
        Animated.timing(pageTranslateX, {
          toValue: 0,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pageOpacity, {
          toValue: 1,
          duration: 170,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    },
    [pageTranslateX, pageOpacity]
  );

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

  const handlePinShortcut = useCallback(() => {
    if (pinEnabled && pinCode.length === 4) {
      lockApp();
    } else {
      setPinSetupOpen(true);
    }
  }, [pinEnabled, pinCode, lockApp]);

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

  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <LocalAuthScreen />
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
          {/* Zero-CPU Static Ambient Backdrop */}
          <AmbientBackdrop />

          {/* Zero-Jank Lazy-Mounted Tab Container with Smooth GPU Directional Slide */}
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

          {/* Floating Liquid Glass Bottom Navigation Capsule */}
          <FloatingTabBar
            activeTab={activeTab}
            lang={language}
            onSelect={handleSelectTab}
          />

          {/* Draggable AssistiveTouch Liquid Glass Bola Oren */}
          <BolaOren
            budgetRemainingPct={remainingPct}
            defaultMood={defaultMood}
            onQuickAdd={openQuickAddBlank}
            onMagicChat={openMagicChat}
            onTransfer={openTransfer}
            onDepositGoal={openDepositGoal}
            onTriggerPin={handlePinShortcut}
          />

          {/* Mount modals only when open to save memory on low-end devices */}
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

          {/* Apple-style First-Open Splash Animation */}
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
});

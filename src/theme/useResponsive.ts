import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ResponsiveMetrics {
  windowWidth: number;
  windowHeight: number;
  contentWidth: number;
  isSmallPhone: boolean;
  isLargePhone: boolean;
  isCompactHeight: boolean;
  isTablet: boolean;
  gutter: number;
  walletCardWidth: number;
  walletCardHeight: number;
  donutSize: number;
  quickCircleSize: number;
  barWidth: number;
  catCardWidth: number;
  safeTop: number;
  safeBottom: number;
  bottomScrollPadding: number;
  scaleFont: (size: number) => number;
}

/**
 * Adaptive mobile metrics hook that scales spacing, cards, charts, and typography
 * smoothly across compact phones (320-360px), standard phones (375-393px),
 * large phones (412-430px), and tablets/desktop web viewports.
 */
export function useResponsive(): ResponsiveMetrics {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const contentWidth = Platform.OS === 'web' ? Math.min(width, 460) : Math.min(width, 520);
  const isSmallPhone = contentWidth < 360;
  const isLargePhone = contentWidth >= 410;
  const isCompactHeight = height < 700;
  const isTablet = width >= 600;

  const gutter = isSmallPhone ? 14 : isLargePhone ? 20 : 16;
  const innerWidth = contentWidth - gutter * 2;

  const walletCardWidth = Math.max(220, Math.min(300, Math.round(innerWidth * 0.78)));
  const walletCardHeight = isSmallPhone ? 126 : 142;
  const donutSize = isSmallPhone ? 98 : isLargePhone ? 124 : 114;
  const quickCircleSize = isSmallPhone ? 48 : isLargePhone ? 58 : 54;
  const barWidth = Math.max(18, Math.min(30, Math.floor((innerWidth - 52) / 10)));
  const catCardWidth = Math.max(96, Math.min(126, Math.floor((innerWidth - 20) / 3)));

  const safeTop = Math.max(insets.top, Platform.OS === 'android' ? 12 : 6);
  const safeBottom = Math.max(insets.bottom, 10);
  const bottomScrollPadding = safeBottom + 104;

  const fontScale = isSmallPhone ? 0.93 : isLargePhone ? 1.03 : 1;
  const scaleFont = (size: number) => Math.round(size * fontScale * 10) / 10;

  return {
    windowWidth: width,
    windowHeight: height,
    contentWidth,
    isSmallPhone,
    isLargePhone,
    isCompactHeight,
    isTablet,
    gutter,
    walletCardWidth,
    walletCardHeight,
    donutSize,
    quickCircleSize,
    barWidth,
    catCardWidth,
    safeTop,
    safeBottom,
    bottomScrollPadding,
    scaleFont,
  };
}

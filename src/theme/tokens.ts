export const Colors = {
  // Richer Warm Butter-Cream Canvas & Tactile Surfaces
  canvas: '#FDF6EC',
  canvasDeep: '#F4E8D8',
  card: 'rgba(255, 253, 249, 0.92)',
  cardSolid: '#FFFFFF',
  cardSoft: '#F6EBD9',

  // Liquid Glass Tokens (Crisper highlights & bolder tactile borders)
  glassFill: 'rgba(255, 252, 247, 0.78)',
  glassFillStrong: 'rgba(255, 253, 249, 0.90)',
  glassCaramelTint: 'rgba(232, 122, 53, 0.16)',
  glassBorder: 'rgba(255, 255, 255, 0.95)',
  glassBorderSubtle: 'rgba(186, 146, 108, 0.28)',
  cardBorder: '#EADBC8',
  glassBackdrop: 'rgba(43, 33, 27, 0.30)',

  // Bold Cartoon-Cozy Brand (Kucing Oren Tangerine & Caramel)
  caramel: '#E87A35',
  caramelText: '#C95B1A',
  caramelDark: '#B04A10',
  caramelSoft: '#FFE8D4',
  sand: '#F2B866',
  sandSoft: '#FFF2DA',

  // Punchy Semantic Status Colors (More vivid & decisive)
  sage: '#2EA878',
  sageText: '#1F835C',
  sageSoft: '#D9F5E8',
  rose: '#E55D5D',
  roseText: '#C43E3E',
  roseSoft: '#FFE2E2',
  amber: '#F2A922',
  amberSoft: '#FFF2CC',
  sky: '#3D8CE0',
  skySoft: '#DCEEFF',
  lavender: '#8565E6',
  lavenderSoft: '#ECE6FF',

  // Crisp Espresso Ink Typography
  textPrimary: '#2B211B',
  textSecondary: '#594A40',
  textMuted: '#78685D',
  white: '#FFFFFF',

  // Dividers & Warm Tactile Shadows
  divider: 'rgba(120, 104, 93, 0.16)',
  shadowWarm: '#6B4423',
} as const;

export const Radii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

export const TabularNumStyle = {
  fontVariant: ['tabular-nums' as const],
};

export const Colors = {
  // Calm Warm Canvas & Surfaces
  canvas: '#FAF6F0',
  canvasDeep: '#F3ECE2',
  card: 'rgba(255, 255, 255, 0.88)',
  cardSolid: '#FFFFFF',
  cardSoft: '#F6EFE6',

  // Liquid Glass Tokens
  glassFill: 'rgba(255, 251, 246, 0.74)',
  glassFillStrong: 'rgba(255, 252, 248, 0.86)',
  glassCaramelTint: 'rgba(216, 137, 85, 0.18)',
  glassBorder: 'rgba(255, 255, 255, 0.88)',
  glassBorderSubtle: 'rgba(216, 185, 158, 0.35)',
  glassBackdrop: 'rgba(46, 36, 28, 0.24)',

  // Brand (Kucing Oren Calm Caramel)
  caramel: '#D88955',
  caramelText: '#C2713D', // WCAG AA optimized on light warm cream
  caramelDark: '#B56332',
  caramelSoft: '#F8E7D8',
  sand: '#E8C5A5',
  sandSoft: '#F7EBD9',

  // Semantic Calm Status
  sage: '#7BB69B',
  sageText: '#4F8C71',
  sageSoft: '#E4F2EB',
  rose: '#E09388',
  roseText: '#C76D62',
  roseSoft: '#FBEAE7',
  amber: '#E4B363',
  amberSoft: '#FCF2DC',

  // Typography
  textPrimary: '#3A322C',
  textSecondary: '#665A51',
  textMuted: '#7A6D63',
  white: '#FFFFFF',

  // Dividers & Borders
  divider: 'rgba(122, 109, 99, 0.14)',
  shadowWarm: '#7C5A3E',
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

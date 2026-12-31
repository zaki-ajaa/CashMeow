import { WalletAccent } from '../types/models';

export interface WalletColorPalette {
  id: WalletAccent;
  labelId: string;
  labelEn: string;
  main: string;
  soft: string;
  dark: string;
}

export const WALLET_PALETTES: WalletColorPalette[] = [
  { id: 'caramel', labelId: 'Oren', labelEn: 'Orange', main: '#E87A35', soft: '#FFE8D4', dark: '#B04A10' },
  { id: 'sand', labelId: 'Kuning', labelEn: 'Gold', main: '#F2A922', soft: '#FFF2CC', dark: '#B37409' },
  { id: 'sage', labelId: 'Hijau', labelEn: 'Mint', main: '#2EA878', soft: '#D9F5E8', dark: '#1B7451' },
  { id: 'sky', labelId: 'Biru', labelEn: 'Sky', main: '#3D8CE0', soft: '#DCEEFF', dark: '#2160A8' },
  { id: 'lavender', labelId: 'Ungu', labelEn: 'Violet', main: '#8565E6', soft: '#ECE6FF', dark: '#593BB8' },
  { id: 'teal', labelId: 'Tosca', labelEn: 'Teal', main: '#1FA3A3', soft: '#D6F5F5', dark: '#126E6E' },
  { id: 'rose', labelId: 'Merah', labelEn: 'Coral', main: '#E55D5D', soft: '#FFE2E2', dark: '#B03434' },
  { id: 'plum', labelId: 'Pink', labelEn: 'Berry', main: '#C95B93', soft: '#FCE3F0', dark: '#943566' },
];

export function getWalletPalette(accent: WalletAccent): WalletColorPalette {
  return WALLET_PALETTES.find((p) => p.id === accent) ?? WALLET_PALETTES[0];
}

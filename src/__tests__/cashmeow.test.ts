/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMagicInput } from '../utils/magicParser';
import { formatCompactIDR, formatIDR } from '../utils/format';
import { computeOrenMood, getHomeOrenQuote, getOrbMenuQuote } from '../data/orenQuotes';
import { DEFAULT_CATEGORIES, createDemoSnapshot } from '../data/seedData';
import { WALLET_PALETTES, getWalletPalette } from '../theme/walletColors';
import {
  mergeByIdTimestamp,
  mergeCloudSettingsWithLocalPin,
  mergeDynamicCategories,
} from '../utils/syncMerge';

const demo = createDemoSnapshot('Raka', 'raka@cashmeow.app');

test('Magic Parser handles Indonesian expense: "kopi 25rb gopay"', () => {
  const res = parseMagicInput('kopi 25rb gopay', demo.wallets, DEFAULT_CATEGORIES);
  assert.equal(res.type, 'expense');
  assert.equal(res.amount, 25_000);
  assert.equal(res.categoryId, 'coffee');
  assert.equal(res.walletId, 'w-gopay');
  assert.equal(res.title, 'Kopi');
});

test('Magic Parser handles English expense: "coffee 25k gopay"', () => {
  const res = parseMagicInput('coffee 25k gopay', demo.wallets, DEFAULT_CATEGORIES);
  assert.equal(res.type, 'expense');
  assert.equal(res.amount, 25_000);
  assert.equal(res.categoryId, 'coffee');
  assert.equal(res.walletId, 'w-gopay');
});

test('Magic Parser handles Indonesian & English income', () => {
  const idRes = parseMagicInput('gaji 5jt bca', demo.wallets, DEFAULT_CATEGORIES);
  assert.equal(idRes.type, 'income');
  assert.equal(idRes.amount, 5_000_000);
  assert.equal(idRes.categoryId, 'salary');
  assert.equal(idRes.walletId, 'w-bca');

  const enRes = parseMagicInput('salary 5.5m bca', demo.wallets, DEFAULT_CATEGORIES);
  assert.equal(enRes.type, 'income');
  assert.equal(enRes.amount, 5_500_000);
  assert.equal(enRes.categoryId, 'salary');
  assert.equal(enRes.walletId, 'w-bca');
});

test('Magic Parser handles inter-wallet transfer', () => {
  const res = parseMagicInput('transfer 500rb bca ke gopay', demo.wallets, DEFAULT_CATEGORIES);
  assert.equal(res.type, 'transfer');
  assert.equal(res.amount, 500_000);
  assert.equal(res.walletId, 'w-bca');
  assert.equal(res.toWalletId, 'w-gopay');
});

test('IDR formatters support ID/EN compact units and privacy hiding', () => {
  assert.equal(formatIDR(8_450_000), 'Rp 8.450.000');
  assert.equal(formatIDR(8_450_000, true), 'Rp •••••••');
  assert.equal(formatCompactIDR(1_120_000, 'id'), 'Rp 1,12jt');
  assert.equal(formatCompactIDR(1_120_000, 'en'), 'Rp 1.12M');
  assert.equal(formatCompactIDR(780_000, 'id'), 'Rp 780rb');
  assert.equal(formatCompactIDR(780_000, 'en'), 'Rp 780k');
});

test('Kucing Oren mood & bilingual quotes react to budget usage', () => {
  assert.equal(computeOrenMood(30, true), 'sultan');
  assert.equal(computeOrenMood(55, true), 'chill');
  assert.equal(computeOrenMood(82, true), 'curious');
  assert.equal(computeOrenMood(95, false), 'panic');

  const idPanic = getHomeOrenQuote(95, 'id');
  const enPanic = getHomeOrenQuote(95, 'en');
  assert.equal(idPanic.mood, 'panic');
  assert.equal(enPanic.mood, 'panic');
  assert.ok(idPanic.text.includes('95%'));
  assert.ok(enPanic.text.includes('95%'));

  const orbEn = getOrbMenuQuote(68, 'en');
  assert.equal(orbEn.mood, 'wink');
  assert.ok(orbEn.text.includes('68%'));
});

test('Wallet color palette provides 8 distinct color options', () => {
  assert.equal(WALLET_PALETTES.length, 8);
  assert.equal(getWalletPalette('sky').main, '#3D8CE0');
  assert.equal(getWalletPalette('lavender').main, '#8565E6');
});

test('Cloud sync merge resolves conflicts by latest updatedAt timestamp', () => {
  const local = [
    { id: 'w-1', balance: 100_000, updatedAt: '2026-12-30T10:00:00.000Z' },
    { id: 'w-2', balance: 250_000, updatedAt: '2026-12-30T12:00:00.000Z' },
  ];
  const remote = [
    { id: 'w-1', balance: 180_000, updatedAt: '2026-12-30T11:30:00.000Z' },
    { id: 'w-2', balance: 200_000, updatedAt: '2026-12-30T09:00:00.000Z' },
    { id: 'w-3', balance: 500_000, updatedAt: '2026-12-30T13:00:00.000Z' },
  ];
  const merged = mergeByIdTimestamp(local, remote);
  assert.equal(merged.length, 3);
  assert.equal(merged.find((w) => w.id === 'w-1')?.balance, 180_000);
  assert.equal(merged.find((w) => w.id === 'w-2')?.balance, 250_000);
  assert.equal(merged.find((w) => w.id === 'w-3')?.balance, 500_000);
});

test('Cloud settings sync preserves device-local PIN and biometric lock', () => {
  const localSettings = {
    ...demo.settings,
    language: 'id' as const,
    pinEnabled: true,
    pinCode: '4829',
    biometricEnabled: true,
  };
  const synced = mergeCloudSettingsWithLocalPin(
    {
      language: 'en',
      bolaOrenEnabled: false,
      hideBalance: true,
      monthlyBudgetTotal: 6_000_000,
      litePerformanceMode: true,
    },
    localSettings
  );
  assert.equal(synced.language, 'en');
  assert.equal(synced.monthlyBudgetTotal, 6_000_000);
  assert.equal(synced.hideBalance, true);
  assert.equal(synced.pinEnabled, true);
  assert.equal(synced.pinCode, '4829');
  assert.equal(synced.biometricEnabled, true);
});

test('mergeDynamicCategories supports custom additions, default overrides, and hiding defaults', () => {
  const merged = mergeDynamicCategories(DEFAULT_CATEGORIES, [
    {
      id: 'uid_food',
      categoryKey: 'food',
      nameId: 'Kuliner',
      nameEn: 'Dining',
      type: 'expense',
      icon: 'utensils',
      color: '#E07A5F',
      softBg: '#FDEEE9',
      keywords: ['kuliner', 'makan'],
      hidden: false,
    },
    {
      id: 'uid_coffee',
      categoryKey: 'coffee',
      nameId: 'Kopi',
      nameEn: 'Coffee',
      type: 'expense',
      icon: 'coffee',
      color: '#D48C46',
      softBg: '#FBF1E4',
      keywords: ['kopi'],
      hidden: true,
    },
    {
      id: 'uid_cat-health',
      categoryKey: 'cat-health',
      nameId: 'Kesehatan',
      nameEn: 'Health',
      type: 'expense',
      icon: 'heart',
      color: '#D95B5B',
      softBg: '#FDECEC',
      keywords: ['obat', 'dokter'],
      hidden: false,
    },
  ]);

  assert.equal(merged.find((c) => c.id === 'food')?.nameId, 'Kuliner');
  assert.equal(merged.find((c) => c.id === 'coffee'), undefined);
  const custom = merged.find((c) => c.id === 'cat-health');
  assert.ok(custom);
  assert.equal(custom?.isCustom, true);
  assert.equal(custom?.icon, 'heart');
});

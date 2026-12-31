/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMagicInput } from '../utils/magicParser';
import { formatCompactIDR, formatIDR } from '../utils/format';
import { computeOrenMood, getHomeOrenQuote, getOrbMenuQuote } from '../data/orenQuotes';
import { DEFAULT_CATEGORIES, createDemoSnapshot } from '../data/seedData';
import { WALLET_PALETTES, getWalletPalette } from '../theme/walletColors';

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

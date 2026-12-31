import { Category, TransactionType, Wallet } from '../types/models';

export interface ParsedMagicInput {
  amount: number | null;
  type: TransactionType;
  categoryId: string | null;
  walletId: string | null;
  toWalletId: string | null;
  title: string;
}

const INCOME_KEYWORDS = [
  'gaji',
  'salary',
  'bonus',
  'freelance',
  'proyek',
  'project',
  'masuk',
  'income',
  'terima',
  'dividen',
  'uang saku',
  'allowance',
  'thr',
  'cashback',
  'refund',
  'cuan',
];

const TRANSFER_KEYWORDS = ['transfer', 'tf', 'pindah', 'topup', 'top-up', 'isi saldo', 'move'];

/**
 * Parses natural bilingual Indonesian & English cashflow phrases such as:
 * - "kopi 25rb gopay"
 * - "coffee 25k gopay"
 * - "gaji 5jt bca"
 * - "salary 5.5m bca"
 * - "transfer 500rb bca ke gopay"
 * - "makan siang 45000 tunai"
 */
export function parseMagicInput(
  rawInput: string,
  wallets: Wallet[],
  categories: Category[]
): ParsedMagicInput {
  const input = rawInput.trim();
  const lower = input.toLowerCase();

  if (!input) {
    return {
      amount: null,
      type: 'expense',
      categoryId: null,
      walletId: null,
      toWalletId: null,
      title: '',
    };
  }

  // 1. Parse amount (supports 25rb, 25k, 1,5jt, 1.5m, 25.000, 25000, rp 25rb)
  let amount: number | null = null;
  let amountToken = '';

  const unitRegex = /(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(jt|juta|m|rb|ribu|rbu|k)\b/i;
  const unitMatch = lower.match(unitRegex);
  if (unitMatch) {
    const numStr = unitMatch[1].replace(',', '.');
    const base = parseFloat(numStr);
    const unit = unitMatch[2].toLowerCase();
    if (!Number.isNaN(base)) {
      if (unit === 'jt' || unit === 'juta' || unit === 'm') {
        amount = Math.round(base * 1_000_000);
      } else {
        amount = Math.round(base * 1_000);
      }
      amountToken = unitMatch[0];
    }
  } else {
    const plainRegex = /(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,})\b/i;
    const plainMatch = lower.match(plainRegex);
    if (plainMatch) {
      const cleaned = plainMatch[1].replace(/[.,]/g, '');
      const parsed = parseInt(cleaned, 10);
      if (!Number.isNaN(parsed) && parsed > 0) {
        amount = parsed;
        amountToken = plainMatch[0];
      }
    }
  }

  // 2. Detect transaction type
  let type: TransactionType = 'expense';
  if (TRANSFER_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower))) {
    type = 'transfer';
  } else if (INCOME_KEYWORDS.some((kw) => lower.includes(kw))) {
    type = 'income';
  }

  // 3. Detect wallet(s)
  const matchedWallets: { wallet: Wallet; index: number; alias: string }[] = [];
  for (const w of wallets) {
    const aliases = [w.name.toLowerCase()];
    if (w.type === 'cash') aliases.push('cash', 'tunai', 'dompet');
    if (w.name.toLowerCase().includes('gopay')) aliases.push('gp');
    if (w.name.toLowerCase().includes('shopeepay')) aliases.push('spay');

    for (const alias of aliases) {
      const idx = lower.indexOf(alias);
      if (idx !== -1) {
        matchedWallets.push({ wallet: w, index: idx, alias });
        break;
      }
    }
  }
  matchedWallets.sort((a, b) => a.index - b.index);

  const walletId = matchedWallets[0]?.wallet.id ?? null;
  const toWalletId =
    type === 'transfer' && matchedWallets.length >= 2 ? matchedWallets[1].wallet.id : null;

  // 4. Detect category based on type and bilingual keywords
  let categoryId: string | null = null;
  if (type !== 'transfer') {
    const candidates = categories.filter((c) => c.type === type);
    for (const cat of candidates) {
      const allKeywords = [
        cat.nameId.toLowerCase(),
        cat.nameEn.toLowerCase(),
        ...cat.keywords.map((k) => k.toLowerCase()),
      ];
      if (allKeywords.some((kw) => kw.length > 0 && lower.includes(kw))) {
        categoryId = cat.id;
        break;
      }
    }
  }

  // 5. Extract clean human-readable title
  let titleText = input;
  if (amountToken) {
    titleText = titleText.replace(new RegExp(escapeRegex(amountToken), 'i'), ' ');
  }
  for (const mw of matchedWallets) {
    titleText = titleText.replace(new RegExp(`\\b${escapeRegex(mw.alias)}\\b`, 'gi'), ' ');
  }
  titleText = titleText
    .replace(/\b(via|pakai|pake|dari|ke|to|from|with|by|di)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const title =
    titleText.length > 0
      ? titleText.charAt(0).toUpperCase() + titleText.slice(1)
      : '';

  return {
    amount,
    type,
    categoryId,
    walletId,
    toWalletId,
    title,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

import { Language } from '../types/models';
import { translations } from '../i18n/translations';

export function formatIDR(amount: number, hidden = false): string {
  if (hidden) return 'Rp •••••••';
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatSignedIDR(
  amount: number,
  type: 'expense' | 'income' | 'transfer',
  hidden = false
): string {
  if (hidden) return 'Rp •••••';
  const base = formatIDR(Math.abs(amount));
  if (type === 'expense') return `-${base}`;
  if (type === 'income') return `+${base}`;
  return base;
}

export function formatCompactIDR(amount: number, lang: Language, hidden = false): string {
  if (hidden) return 'Rp •••';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2).replace(/\.?0+$/, '');
    return lang === 'id' ? `${sign}Rp ${val.replace('.', ',')}jt` : `${sign}Rp ${val}M`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return lang === 'id' ? `${sign}Rp ${val}rb` : `${sign}Rp ${val}k`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatRelativeDate(isoDate: string, lang: Language): string {
  const d = new Date(isoDate);
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(d, now)) {
    return `${translations[lang].today}, ${hh}:${mm}`;
  }
  if (isSameDay(d, yesterday)) {
    return `${translations[lang].yesterday}, ${hh}:${mm}`;
  }

  const monthsId = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = (lang === 'id' ? monthsId : monthsEn)[d.getMonth()];
  return `${d.getDate()} ${monthLabel}, ${hh}:${mm}`;
}

export function getMondayBasedDayIndex(date: Date): number {
  // 0 = Mon ... 6 = Sun
  return (date.getDay() + 6) % 7;
}

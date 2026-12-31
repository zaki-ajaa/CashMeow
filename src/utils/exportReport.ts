import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Category, Language, Transaction, Wallet } from '../types/models';
import { formatIDR } from './format';

export function buildTransactionsCsv(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
): string {
  const header =
    lang === 'id'
      ? 'Tanggal,Tipe,Judul,Kategori,Dompet,Nominal,Catatan'
      : 'Date,Type,Title,Category,Wallet,Amount,Note';

  const rows = transactions.map((tx) => {
    const wallet = wallets.find((w) => w.id === tx.walletId)?.name ?? tx.walletId;
    const cat = categories.find((c) => c.id === tx.categoryId);
    const catName = cat ? (lang === 'id' ? cat.nameId : cat.nameEn) : tx.categoryId;
    const dateStr = new Date(tx.date).toISOString().slice(0, 16).replace('T', ' ');
    const safe = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    return [
      safe(dateStr),
      safe(tx.type),
      safe(tx.title),
      safe(catName),
      safe(wallet),
      String(tx.type === 'expense' ? -tx.amount : tx.amount),
      safe(tx.note ?? ''),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function buildReportHtml(
  userName: string,
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
): string {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const net = totalIncome - totalExpense;

  const rowsHtml = transactions
    .map((tx) => {
      const wallet = wallets.find((w) => w.id === tx.walletId)?.name ?? '-';
      const cat = categories.find((c) => c.id === tx.categoryId);
      const catName = cat ? (lang === 'id' ? cat.nameId : cat.nameEn) : tx.type;
      const color = tx.type === 'income' ? '#4F8C71' : tx.type === 'expense' ? '#C76D62' : '#7A6D63';
      const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      return `
        <tr>
          <td>${new Date(tx.date).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US')}</td>
          <td><strong>${escapeHtml(tx.title)}</strong></td>
          <td>${escapeHtml(catName)}</td>
          <td>${escapeHtml(wallet)}</td>
          <td style="text-align:right;color:${color};font-weight:600">${sign}${formatIDR(tx.amount)}</td>
        </tr>`;
    })
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #FAF6F0; color: #3A322C; padding: 28px; }
          .header { background: #D88955; color: #fff; border-radius: 18px; padding: 20px 24px; margin-bottom: 20px; }
          .summary { display: flex; gap: 12px; margin-bottom: 20px; }
          .box { flex: 1; background: #fff; border-radius: 14px; padding: 14px; border: 1px solid #EFE5D8; }
          table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 14px; overflow: hidden; }
          th, td { padding: 10px 12px; border-bottom: 1px solid #F3ECE2; font-size: 13px; text-align: left; }
          th { background: #F7EBD9; color: #3A322C; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 style="margin:0 0 4px 0;">CashMeow 🐾 ${lang === 'id' ? 'Laporan Keuangan' : 'Financial Report'}</h1>
          <div>${escapeHtml(userName)} • ${new Date().toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US')}</div>
        </div>
        <div class="summary">
          <div class="box"><div>${lang === 'id' ? 'Pemasukan' : 'Income'}</div><h3 style="margin:6px 0 0;color:#4F8C71">+${formatIDR(totalIncome)}</h3></div>
          <div class="box"><div>${lang === 'id' ? 'Pengeluaran' : 'Spending'}</div><h3 style="margin:6px 0 0;color:#C76D62">-${formatIDR(totalExpense)}</h3></div>
          <div class="box"><div>${lang === 'id' ? 'Arus Kas Bersih' : 'Net Cashflow'}</div><h3 style="margin:6px 0 0;color:#3A322C">${formatIDR(net)}</h3></div>
        </div>
        <table>
          <thead>
            <tr>
              <th>${lang === 'id' ? 'Tanggal' : 'Date'}</th>
              <th>${lang === 'id' ? 'Transaksi' : 'Transaction'}</th>
              <th>${lang === 'id' ? 'Kategori' : 'Category'}</th>
              <th>${lang === 'id' ? 'Dompet' : 'Wallet'}</th>
              <th style="text-align:right">${lang === 'id' ? 'Nominal' : 'Amount'}</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
    </html>
  `;
}

export async function exportReportPdf(
  userName: string,
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
): Promise<boolean> {
  const html = buildReportHtml(userName, transactions, wallets, categories, lang);
  if (Platform.OS === 'web') {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cashmeow-report-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'CashMeow PDF' });
  }
  return true;
}

export function exportReportCsvWebOrPreview(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
): string {
  const csv = buildTransactionsCsv(transactions, wallets, categories, lang);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cashmeow-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return csv;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

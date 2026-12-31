import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Category, Language, Transaction, Wallet } from '../types/models';
import { formatCompactIDR, formatIDR, getMondayBasedDayIndex } from './format';

export function buildReportFileName(lang: Language, ext: 'pdf' | 'csv', date: Date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const prefix = lang === 'id' ? 'Laporan_Keuangan_CashMeow' : 'CashMeow_Financial_Report';
  return `${prefix}_${dd}-${mm}-${yyyy}.${ext}`;
}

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
    const d = new Date(tx.date);
    const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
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

  // Prepend UTF-8 BOM so Microsoft Excel & Google Sheets open Indonesian symbols cleanly
  return '\uFEFF' + [header, ...rows].join('\n');
}

export function buildReportHtml(
  userName: string,
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language,
  reportDate: Date = new Date()
): string {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const net = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpense) / totalIncome) * 100)) : 0;

  const formattedDate = reportDate.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // 1. Category breakdown for SVG Donut Chart
  const byCat = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    byCat.set(tx.categoryId, (byCat.get(tx.categoryId) ?? 0) + tx.amount);
  }
  const catStats = Array.from(byCat.entries())
    .map(([catId, amount]) => {
      const cat = categories.find((c) => c.id === catId);
      return {
        label: cat ? (lang === 'id' ? cat.nameId : cat.nameEn) : lang === 'id' ? 'Lainnya' : 'Other',
        color: cat?.color ?? '#E87A35',
        amount,
        pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const donutRadius = 46;
  const donutCirc = 2 * Math.PI * donutRadius;
  let cumPct = 0;
  const donutSegmentsSvg = catStats
    .map((seg) => {
      const dash = Math.max(0, (seg.pct / 100) * donutCirc - 2);
      const offset = -((cumPct / 100) * donutCirc);
      cumPct += seg.pct;
      return `<circle cx="62" cy="62" r="${donutRadius}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(
        2
      )} ${donutCirc.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />`;
    })
    .join('');

  const catLegendHtml = catStats
    .map(
      (s) => `
      <div class="legend-row">
        <div class="legend-left">
          <span class="dot" style="background:${s.color}"></span>
          <span>${escapeHtml(s.label)}</span>
        </div>
        <div class="legend-right">
          <strong>${s.pct}%</strong>
          <span class="muted">(${formatCompactIDR(s.amount, lang)})</span>
        </div>
      </div>`
    )
    .join('');

  // 2. 7-Day Bar Chart SVG
  const daily = [0, 0, 0, 0, 0, 0, 0];
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const idx = getMondayBasedDayIndex(new Date(tx.date));
    daily[idx] += tx.amount;
  }
  const maxDaily = Math.max(1, ...daily);
  const peakIdx = daily.indexOf(Math.max(...daily));
  const dayLabels =
    lang === 'id'
      ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const barSvg = daily
    .map((val, i) => {
      const barH = Math.max(10, Math.round((val / maxDaily) * 84));
      const x = 14 + i * 38;
      const y = 98 - barH;
      const fill = i === peakIdx && val > 0 ? '#E87A35' : '#F2C6A0';
      const topLbl = val > 0 ? formatCompactIDR(val, lang).replace('Rp ', '') : '';
      return `
        <g>
          ${topLbl ? `<text x="${x + 12}" y="${y - 5}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#594A40">${escapeHtml(topLbl)}</text>` : ''}
          <rect x="${x}" y="${y}" width="24" height="${barH}" rx="6" fill="${fill}" />
          <text x="${x + 12}" y="114" text-anchor="middle" font-size="10" font-weight="${i === peakIdx ? '800' : '600'}" fill="${i === peakIdx ? '#2B211B' : '#78685D'}">${dayLabels[i]}</text>
        </g>`;
    })
    .join('');

  // 3. Wallets Strip
  const walletsHtml = wallets
    .map(
      (w) => `
      <div class="wallet-chip">
        <div class="wallet-name">${escapeHtml(w.name)}</div>
        <div class="wallet-bal">${formatIDR(w.balance)}</div>
      </div>`
    )
    .join('');

  // 4. Ledger Table
  const rowsHtml = transactions
    .map((tx) => {
      const wallet = wallets.find((w) => w.id === tx.walletId)?.name ?? '-';
      const cat = categories.find((c) => c.id === tx.categoryId);
      const catName = cat ? (lang === 'id' ? cat.nameId : cat.nameEn) : tx.type;
      const color = tx.type === 'income' ? '#1F835C' : tx.type === 'expense' ? '#C43E3E' : '#594A40';
      const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      return `
        <tr>
          <td>${new Date(tx.date).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US')}</td>
          <td><strong>${escapeHtml(tx.title)}</strong></td>
          <td><span class="cat-tag">${escapeHtml(catName)}</span></td>
          <td>${escapeHtml(wallet)}</td>
          <td style="text-align:right;color:${color};font-weight:700">${sign}${formatIDR(tx.amount)}</td>
        </tr>`;
    })
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(buildReportFileName(lang, 'pdf', reportDate))}</title>
        <style>
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #FDF6EC; color: #2B211B; padding: 24px; margin: 0; }
          .header { background: linear-gradient(135deg, #EE8B44, #C95A1C); color: #fff; border-radius: 20px; padding: 20px 24px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
          .header h1 { margin: 0 0 4px 0; font-size: 22px; }
          .header-sub { font-size: 13px; opacity: 0.92; }
          .rate-pill { background: rgba(255,255,255,0.22); border: 1px solid rgba(255,255,255,0.45); border-radius: 999px; padding: 8px 14px; text-align: right; }
          .rate-pill small { display: block; font-size: 10px; opacity: 0.9; }
          .rate-pill strong { font-size: 16px; }
          .kpi-row { display: flex; gap: 12px; margin-bottom: 16px; }
          .kpi { flex: 1; background: #fff; border-radius: 16px; padding: 14px 16px; border: 1.5px solid #EADBC8; }
          .kpi-lbl { font-size: 11.5px; color: #78685D; font-weight: 700; }
          .kpi-val { font-size: 18px; font-weight: 800; margin-top: 4px; }
          .charts-row { display: flex; gap: 12px; margin-bottom: 16px; }
          .chart-card { flex: 1; background: #fff; border-radius: 16px; padding: 15px; border: 1.5px solid #EADBC8; }
          .chart-title { font-size: 13px; font-weight: 800; margin: 0 0 10px 0; color: #2B211B; }
          .donut-wrap { display: flex; align-items: center; gap: 12px; }
          .legend { flex: 1; }
          .legend-row { display: flex; justify-content: space-between; align-items: center; font-size: 11px; margin-bottom: 5px; }
          .legend-left { display: flex; align-items: center; gap: 6px; font-weight: 600; }
          .dot { width: 8px; height: 8px; border-radius: 4px; display: inline-block; }
          .muted { color: #78685D; font-size: 10px; margin-left: 2px; }
          .wallets-row { display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
          .wallet-chip { flex: 1; min-width: 110px; background: #FFF9F2; border: 1.2px solid #EADBC8; border-radius: 14px; padding: 10px 12px; }
          .wallet-name { font-size: 11px; color: #78685D; font-weight: 700; }
          .wallet-bal { font-size: 14px; font-weight: 800; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 16px; overflow: hidden; border: 1.5px solid #EADBC8; }
          th, td { padding: 9px 11px; border-bottom: 1px solid #F3E8DA; font-size: 12px; text-align: left; }
          th { background: #FFF2DA; color: #2B211B; font-weight: 800; }
          tr:nth-child(even) td { background: #FFFCF8; }
          .cat-tag { background: #F6EBD9; color: #594A40; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; }
          .footer { text-align: center; font-size: 10.5px; color: #78685D; margin-top: 16px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>CashMeow — ${lang === 'id' ? 'Laporan Keuangan' : 'Financial Report'}</h1>
            <div class="header-sub">${escapeHtml(userName)} • ${escapeHtml(formattedDate)}</div>
          </div>
          <div class="rate-pill">
            <small>${lang === 'id' ? 'Rasio Tabungan' : 'Savings Rate'}</small>
            <strong>${savingsRate}%</strong>
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi">
            <div class="kpi-lbl">${lang === 'id' ? 'Total Pemasukan' : 'Total Income'}</div>
            <div class="kpi-val" style="color:#1F835C">+${formatIDR(totalIncome)}</div>
          </div>
          <div class="kpi">
            <div class="kpi-lbl">${lang === 'id' ? 'Total Pengeluaran' : 'Total Spending'}</div>
            <div class="kpi-val" style="color:#C43E3E">-${formatIDR(totalExpense)}</div>
          </div>
          <div class="kpi">
            <div class="kpi-lbl">${lang === 'id' ? 'Arus Kas Bersih' : 'Net Cashflow'}</div>
            <div class="kpi-val" style="color:#2B211B">${formatIDR(net)}</div>
          </div>
        </div>

        <div class="charts-row">
          <div class="chart-card">
            <div class="chart-title">${lang === 'id' ? 'Distribusi Pengeluaran' : 'Spending Breakdown'}</div>
            <div class="donut-wrap">
              <svg width="124" height="124" viewBox="0 0 124 124" style="flex-shrink:0">
                <g transform="rotate(-90 62 62)">
                  <circle cx="62" cy="62" r="${donutRadius}" fill="none" stroke="#F3E8DA" stroke-width="18" />
                  ${donutSegmentsSvg}
                </g>
                <text x="62" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#2B211B">${escapeHtml(formatCompactIDR(totalExpense, lang))}</text>
                <text x="62" y="73" text-anchor="middle" font-size="8.5" fill="#78685D">${lang === 'id' ? 'Pengeluaran' : 'Spending'}</text>
              </svg>
              <div class="legend">${catLegendHtml || `<span class="muted">${lang === 'id' ? 'Belum ada pengeluaran' : 'No spending yet'}</span>`}</div>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-title">${lang === 'id' ? 'Statistik Pengeluaran Harian' : 'Daily Spending Statistics'}</div>
            <svg width="100%" height="124" viewBox="0 0 280 124">
              <line x1="8" y1="98" x2="272" y2="98" stroke="#EADBC8" stroke-width="1.2" />
              ${barSvg}
            </svg>
          </div>
        </div>

        <div class="wallets-row">${walletsHtml}</div>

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

        <div class="footer">Generated by CashMeow • ${escapeHtml(formattedDate)}</div>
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
): Promise<string> {
  const now = new Date();
  const fileName = buildReportFileName(lang, 'pdf', now);
  const html = buildReportHtml(userName, transactions, wallets, categories, lang, now);

  if (Platform.OS === 'web') {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.replace(/\.pdf$/, '.html');
    a.click();
    URL.revokeObjectURL(url);
    return fileName;
  }

  const { uri } = await Print.printToFileAsync({ html });
  let targetUri = uri;

  if (FileSystem.cacheDirectory) {
    const namedUri = `${FileSystem.cacheDirectory}${fileName}`;
    try {
      await FileSystem.deleteAsync(namedUri, { idempotent: true });
      await FileSystem.copyAsync({ from: uri, to: namedUri });
      targetUri = namedUri;
    } catch {
      targetUri = uri;
    }
  }

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(targetUri, {
      mimeType: 'application/pdf',
      dialogTitle: fileName,
      UTI: 'com.adobe.pdf',
    });
  }
  return fileName;
}

export async function exportReportCsv(
  transactions: Transaction[],
  wallets: Wallet[],
  categories: Category[],
  lang: Language
): Promise<string> {
  const now = new Date();
  const fileName = buildReportFileName(lang, 'csv', now);
  const csv = buildTransactionsCsv(transactions, wallets, categories, lang);

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    return fileName;
  }

  if (FileSystem.cacheDirectory) {
    const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, csv, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: fileName,
        UTI: 'public.comma-separated-values-text',
      });
    }
  }
  return fileName;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

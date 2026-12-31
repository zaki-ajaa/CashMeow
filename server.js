const path = require('path');
const fs = require('fs');
const express = require('express');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        projectId: firebaseConfig.projectId,
      });

const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

// Security headers & CORS for mobile APK API clients
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

function resolveAllowedMobileRedirect(rawState) {
  const fallback = 'cashmeow://auth';
  if (!rawState) return fallback;
  try {
    const str = String(rawState);
    const decoded = str.startsWith('%7B') ? decodeURIComponent(str) : str;
    const parsed = JSON.parse(decoded);
    const candidate = String(parsed && parsed.appRedirectUri ? parsed.appRedirectUri : '').trim();
    if (
      candidate.startsWith('cashmeow://') ||
      candidate.startsWith('com.cashmeow.app://') ||
      candidate.startsWith('exp://')
    ) {
      return candidate;
    }
  } catch {
    // ignore malformed state
  }
  return fallback;
}

function buildDeepLinkWithParams(baseUri, paramsObj) {
  const sep = baseUri.includes('?') ? '&' : '?';
  const qs = Object.entries(paramsObj)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `${baseUri}${sep}${qs}` : baseUri;
}

function sendMobileOAuthBridgePage(res, { baseRedirectUri, idToken, oauthError }) {
  const deepLink = buildDeepLinkWithParams(baseRedirectUri, {
    id_token: idToken,
    error: oauthError,
  });
  const qsOnly = deepLink.includes('?') ? deepLink.slice(deepLink.indexOf('?')) : '';
  const androidIntentLink = `intent://auth${qsOnly}#Intent;scheme=cashmeow;package=com.cashmeow.app;end`;

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CashMeow — Kembali ke Aplikasi</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #FAF6F0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #2B211B;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      width: 100%;
      max-width: 360px;
      background: #FFFFFF;
      border: 2px solid #EADBC8;
      border-radius: 26px;
      padding: 28px 22px;
      text-align: center;
      box-shadow: 0 12px 28px rgba(120, 78, 42, 0.12);
    }
    .badge {
      display: inline-block;
      background: #DFF6EC;
      color: #1A7551;
      font-weight: 800;
      font-size: 12px;
      padding: 6px 14px;
      border-radius: 999px;
      margin-bottom: 14px;
    }
    h1 { font-size: 21px; margin: 0 0 8px; font-weight: 900; }
    p { font-size: 13.5px; line-height: 1.5; color: #6B5C52; margin: 0 0 20px; }
    .btn {
      display: block;
      width: 100%;
      box-sizing: border-box;
      background: #E87A35;
      color: #FFFFFF;
      text-decoration: none;
      font-weight: 800;
      font-size: 15px;
      padding: 14px 18px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    .sublink {
      display: inline-block;
      font-size: 12px;
      color: #8E7D70;
      text-decoration: underline;
      margin-top: 6px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Akun Google Terverifikasi</div>
    <h1>Kembali ke CashMeow 🐾</h1>
    <p>Menghubungkan akun Google kamu ke aplikasi CashMeow. Ketuk tombol di bawah jika belum berpindah otomatis.</p>
    <a id="open-app" class="btn" href=${JSON.stringify(deepLink)}>Buka Aplikasi CashMeow</a>
    <a id="open-intent" class="sublink" href=${JSON.stringify(androidIntentLink)}>Alternatif Buka di Android</a>
  </div>
  <script>
    (function () {
      var target = ${JSON.stringify(deepLink)};
      var hasServerToken = ${JSON.stringify(Boolean(idToken || oauthError))};
      if (!hasServerToken && (window.location.hash || window.location.search)) {
        var raw = (window.location.hash || '').replace(/^#/, '') || (window.location.search || '').replace(/^\\?/, '');
        var params = new URLSearchParams(raw);
        var tok = params.get('id_token') || '';
        var err = params.get('error') || '';
        var st = params.get('state') || '';
        var base = 'cashmeow://auth';
        if (st) {
          try {
            var parsed = JSON.parse(st.indexOf('%7B') === 0 ? decodeURIComponent(st) : st);
            var cand = String((parsed && parsed.appRedirectUri) || '');
            if (cand.indexOf('cashmeow://') === 0 || cand.indexOf('com.cashmeow.app://') === 0 || cand.indexOf('exp://') === 0) {
              base = cand;
            }
          } catch (e) {}
        }
        if (tok || err) {
          var sep = base.indexOf('?') !== -1 ? '&' : '?';
          var q = tok ? ('id_token=' + encodeURIComponent(tok)) : ('error=' + encodeURIComponent(err));
          target = base + sep + q;
          var btn = document.getElementById('open-app');
          var ibtn = document.getElementById('open-intent');
          if (btn) btn.setAttribute('href', target);
          if (ibtn) ibtn.setAttribute('href', 'intent://auth?' + q + '#Intent;scheme=cashmeow;package=com.cashmeow.app;end');
        }
      }
      if (target && (target.indexOf('id_token=') !== -1 || target.indexOf('error=') !== -1)) {
        window.location.replace(target);
      }
    })();
  </script>
</body>
</html>`);
}

// Mobile APK Google OAuth Return Bridge (authorized redirect URI on Cloud Run)
app.post('/__/auth/handler', (req, res) => {
  const idToken = String(req.body?.id_token || '').trim();
  const oauthError = String(req.body?.error || '').trim();
  const baseRedirectUri = resolveAllowedMobileRedirect(req.body?.state);
  return sendMobileOAuthBridgePage(res, { baseRedirectUri, idToken, oauthError });
});

app.get('/__/auth/handler', (req, res) => {
  const idToken = String(req.query?.id_token || '').trim();
  const oauthError = String(req.query?.error || '').trim();
  const baseRedirectUri = resolveAllowedMobileRedirect(req.query?.state);
  return sendMobileOAuthBridgePage(res, { baseRedirectUri, idToken, oauthError });
});

async function requireFirebaseAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(match[1]);
    req.uid = decoded.uid;
    req.userEmail = decoded.email || '';
    return next();
  } catch (err) {
    console.error('Token verification failed:', err.message);
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

function getMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function parseMagicAmount(text) {
  const cleaned = String(text || '').toLowerCase();
  const match = cleaned.match(/(\d+(?:[.,]\d+)?)\s*(jt|juta|m|rb|ribu|k)?\b/);
  if (!match) return 0;
  const num = parseFloat(match[1].replace(',', '.'));
  const unit = match[2] || '';
  if (unit === 'jt' || unit === 'juta' || unit === 'm') return Math.round(num * 1_000_000);
  if (unit === 'rb' || unit === 'ribu' || unit === 'k') return Math.round(num * 1_000);
  return Math.round(num);
}

// Public health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'CashMeow',
    version: '1.0.1',
    timestamp: new Date().toISOString(),
  });
});

// Authenticated Financial Summary API (reads directly via Admin SDK)
app.get('/api/v1/summary', requireFirebaseAuth, async (req, res) => {
  const uid = req.uid;
  try {
    const [userSnap, walletsSnap, txSnap, goalsSnap, billsSnap] = await Promise.all([
      adminDb.collection('users').doc(uid).get(),
      adminDb.collection('wallets').where('ownerId', '==', uid).get(),
      adminDb.collection('transactions').where('ownerId', '==', uid).get(),
      adminDb.collection('goals').where('ownerId', '==', uid).get(),
      adminDb.collection('recurringBills').where('ownerId', '==', uid).get(),
    ]);

    const currentMonth = getMonthKey();
    let totalBalance = 0;
    walletsSnap.forEach((doc) => {
      totalBalance += Number(doc.data().balance) || 0;
    });

    let monthlyIncome = 0;
    let monthlyExpense = 0;
    txSnap.forEach((doc) => {
      const tx = doc.data();
      if (!tx.date) return;
      if (getMonthKey(new Date(tx.date)) !== currentMonth) return;
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') monthlyIncome += amt;
      if (tx.type === 'expense') monthlyExpense += amt;
    });

    let unpaidBillsCount = 0;
    billsSnap.forEach((doc) => {
      if (doc.data().lastPaidMonth !== currentMonth) {
        unpaidBillsCount += 1;
      }
    });

    const monthlyBudgetTotal =
      (userSnap.exists ? Number(userSnap.data().monthlyBudgetTotal) : 0) || 4_500_000;
    const netCashflow = monthlyIncome - monthlyExpense;
    const savingsRatePct =
      monthlyIncome > 0 ? Math.max(0, Math.round((netCashflow / monthlyIncome) * 100)) : 0;
    const budgetUsedPct = Math.round((monthlyExpense / Math.max(1, monthlyBudgetTotal)) * 100);

    return res.json({
      version: '1.0.1',
      month: currentMonth,
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      netCashflow,
      savingsRatePct,
      monthlyBudgetTotal,
      budgetUsedPct,
      walletsCount: walletsSnap.size,
      transactionsCount: txSnap.size,
      goalsCount: goalsSnap.size,
      unpaidBillsCount,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Summary error:', err);
    return res.status(500).json({ error: 'Failed to compute financial summary' });
  }
});

// Authenticated Magic Parse (+ optional atomic commit) API
app.post('/api/v1/magic-parse', requireFirebaseAuth, async (req, res) => {
  const uid = req.uid;
  const text = String(req.body?.text || '').trim().slice(0, 200);
  const commit = Boolean(req.body?.commit);
  if (!text) {
    return res.status(400).json({ error: 'text is required' });
  }

  const amount = parseMagicAmount(text);
  const lower = text.toLowerCase();
  const isIncome = /(gaji|salary|bonus|freelance|cuan|hadiah|gift|refund|cashback)/.test(lower);
  const type = isIncome ? 'income' : 'expense';
  const categoryId = isIncome
    ? /gaji|salary/.test(lower)
      ? 'salary'
      : /freelance|cuan|proyek/.test(lower)
      ? 'freelance'
      : 'gift'
    : /kopi|coffee|latte|matcha|boba/.test(lower)
    ? 'coffee'
    : /ojol|gojek|grab|bensin|parkir|ride|mrt|krl/.test(lower)
    ? 'transport'
    : /kos|listrik|wifi|air|tagihan|rent|bill/.test(lower)
    ? 'housing'
    : /belanja|shopee|tokped|indomaret|alfamart|shop/.test(lower)
    ? 'shopping'
    : /spotify|netflix|bioskop|game|movie/.test(lower)
    ? 'entertainment'
    : 'food';

  const parsed = { text, type, amount, categoryId };
  if (!commit || amount <= 0) {
    return res.json({ parsed, committed: false });
  }

  try {
    const walletsSnap = await adminDb
      .collection('wallets')
      .where('ownerId', '==', uid)
      .limit(10)
      .get();
    if (walletsSnap.empty) {
      return res.status(400).json({ error: 'No wallet found for this account' });
    }
    const matchedDoc =
      walletsSnap.docs.find((d) => lower.includes(String(d.data().name || '').toLowerCase())) ||
      walletsSnap.docs[0];

    const txId = `${uid}_tx-${Date.now()}`;
    const now = new Date().toISOString();

    await adminDb.runTransaction(async (trx) => {
      const wRef = matchedDoc.ref;
      const wSnap = await trx.get(wRef);
      const wData = wSnap.data();
      if (!wSnap.exists || wData.ownerId !== uid) {
        throw new Error('Wallet ownership check failed');
      }
      const nextBalance =
        type === 'income'
          ? (Number(wData.balance) || 0) + amount
          : Math.max(0, (Number(wData.balance) || 0) - amount);

      trx.set(adminDb.collection('transactions').doc(txId), {
        id: txId,
        ownerId: uid,
        type,
        amount,
        categoryId,
        walletId: matchedDoc.id,
        title: text.slice(0, 120),
        date: now,
        updatedAt: now,
      });
      trx.update(wRef, {
        balance: nextBalance,
        updatedAt: now,
      });
    });

    return res.status(201).json({
      parsed,
      committed: true,
      transactionId: txId,
      walletId: matchedDoc.id,
    });
  } catch (err) {
    console.error('Magic commit error:', err);
    return res.status(500).json({ error: 'Failed to save transaction' });
  }
});

// Authenticated Server-Side CSV Export API
app.get('/api/v1/export/csv', requireFirebaseAuth, async (req, res) => {
  const uid = req.uid;
  try {
    const [walletsSnap, txSnap] = await Promise.all([
      adminDb.collection('wallets').where('ownerId', '==', uid).get(),
      adminDb.collection('transactions').where('ownerId', '==', uid).get(),
    ]);

    const walletMap = new Map();
    walletsSnap.forEach((doc) => walletMap.set(doc.id, doc.data().name || doc.id));

    const rows = [];
    txSnap.forEach((doc) => rows.push(doc.data()));
    rows.sort((a, b) => Date.parse(b.date || '') - Date.parse(a.date || ''));

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['Tanggal', 'Tipe', 'Judul', 'Kategori', 'Dompet', 'Nominal (IDR)', 'Catatan'];
    const lines = [
      header.join(','),
      ...rows.map((t) =>
        [
          escapeCsv(t.date),
          escapeCsv(t.type),
          escapeCsv(t.title),
          escapeCsv(t.categoryId),
          escapeCsv(walletMap.get(t.walletId) || t.walletId),
          Number(t.amount) || 0,
          escapeCsv(t.note || ''),
        ].join(',')
      ),
    ];

    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const filename = `Laporan_Keuangan_CashMeow_${dd}-${mm}-${yyyy}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send('\uFEFF' + lines.join('\n'));
  } catch (err) {
    console.error('CSV export error:', err);
    return res.status(500).json({ error: 'Failed to export CSV' });
  }
});

// Serve Expo Web static bundle from ./dist
const distDir = path.join(__dirname, 'dist');
app.use(
  express.static(distDir, {
    maxAge: '1h',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  const indexHtml = path.join(distDir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    return res.sendFile(indexHtml);
  }
  return next();
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`CashMeow v1.0.1 server listening on http://localhost:${port}`);
});

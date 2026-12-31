# CashMeow v1.0.1 🐱✨

Aplikasi pencatat keuangan & *cashflow* pribadi lintas perangkat (**Android APK + Live Web App + Backend API**) dengan nuansa **Calm Warm + Bolder Cartoon + Liquid Glass 2-Tier**, maskot **Kucing Oren** interaktif, **Bola Oren (AssistiveTouch)**, **Magic Text Input Bilingual (ID/EN)**, serta **Google Sign-In tanpa sandi & Real-Time Cloud Sync**.

## Fitur Utama v1.0.1
- **Google Sign-In Tanpa Sandi & Real-Time Cross-Device Sync:** Masuk dengan akun Google yang sama di HP Android atau browser lain, seluruh dompet, transaksi, budget, target tabungan, dan tagihan rutin tersinkronisasi otomatis secara real-time.
- **Beranda Penuh & Informatif:** Carousel 1-kantong-1-card penuh dengan *Aktivitas Terbaru* per kantong, *Cashflow Pulse*, sisa budget bulanan, pengingat tagihan, catat cepat, donut pengeluaran, dan modal *Lihat Semua* lengkap dengan pencarian & filter.
- **Dompet Multi-Akun (8 Tema Warna):** Kelola Bank, E-Wallet, dan Tunai dengan visual alokasi saldo & transfer antar dompet atomik.
- **Magic Text Input Bilingual:** Ketik `"kopi 25rb gopay"` atau `"coffee 25k gopay"` — nominal, kategori, dan dompet otomatis terdeteksi.
- **Analisis & Export Laporan PDF / CSV:** PDF dilengkapi grafik SVG (Donut + Bar 7 Hari) dan penamaan otomatis (`Laporan_Keuangan_CashMeow_DD-MM-YYYY.pdf` / `.csv`).
- **Target Tabungan, Tagihan Rutin & Privasi:** Setor target instan, 1-tap tandai lunas tagihan, kunci PIN 4 digit + Biometrik (lokal per perangkat), Hide Saldo, Mode Ringan hemat GPU, dan navigasi tombol Back Android yang nyaman (double-back untuk keluar).
- **Backend API Terautentikasi (`server.js`):** REST API Node.js/Express dengan verifikasi token Firebase Admin SDK (`/api/health`, `/api/v1/summary`, `/api/v1/magic-parse`, `/api/v1/export/csv`).

## Menjalankan Secara Lokal
```bash
npm install
npm run typecheck
npm test

# Jalankan Expo dev server (Android / iOS / Web)
npm run expo:start

# Build web & jalankan server full-stack (API + Web App)
npm run build
npm start
```

## Build APK Android Otomatis (GitHub Actions)
Setiap push ke branch `main` akan menjalankan workflow `.github/workflows/build-android-apk.yml` untuk menghasilkan **`CashMeow-v1.0.1.apk`** dan mempublikasikannya otomatis ke **GitHub Releases (`apk-latest`)**.

### Opsional: Konfigurasi Google Sign-In untuk APK Android Native
Tambahkan secrets berikut di **GitHub Repo → Settings → Secrets and variables → Actions** agar tombol Google Sign-In langsung aktif di APK Android:
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
- `EXPO_PUBLIC_API_BASE_URL` (URL live Cloud Run backend CashMeow)

## Deploy Web ke Vercel (Opsi A — Hybrid)
Frontend web (`dist/`) di-host di Vercel dengan backend API tetap berjalan di Cloud Run:
1. Import repository GitHub `CashMeow` di **Vercel** (sudah dilengkapi `vercel.json`).
2. Pastikan pengaturan build otomatis terbaca:
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Tambahkan **Environment Variable** di Vercel:
   ```
   EXPO_PUBLIC_API_BASE_URL=https://cashmeow-906382487584.asia-east1.run.app
   ```
4. Klik **Deploy**, lalu daftarkan domain Vercel kamu (mis. `cashmeow.vercel.app`) ke **Firebase Console → Authentication → Settings → Authorized domains** agar Google Sign-In berjalan lancar.

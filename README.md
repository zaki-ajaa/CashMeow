# CashMeow 🐱✨

Aplikasi mobile pencatat keuangan & *cashflow* harian berbasis **React Native (Expo + TypeScript)** dengan nuansa **Calm Warm + Liquid Glass**, maskot **Kucing Oren** interaktif, **Bola Oren** (*AssistiveTouch* opsional), **Magic Text Input**, dan dukungan **Bilingual (`Bahasa Indonesia | English`)**.

## Fitur Utama
- **Nuansa Kalem Hangat & Selective Liquid Glass:** Desain ramah mata dengan arsitektur *2-tier Liquid Glass* (ringan & 60fps di mayoritas HP) + toggle **Mode Ringan (Hemat GPU)**.
- **Kucing Oren Interaktif & Bola Oren:** 5 ekspresi dinamis sesuai kondisi budget & arus kas (*Sultan Hemat*, *Santai*, *Wink*, *Curiga*, *Panik*), tombol melayang *draggable* dengan *floating note* otomatis & menu 6 shortcut cepat.
- **Magic Text Input Bilingual:** Ketik natural seperti `"kopi 25rb gopay"` atau `"salary 5m bca"` untuk otomatis mendeteksi nominal, tipe, kategori, dan dompet.
- **Multi-Dompet, Analisis 7 Hari, Budget, Goals & Tagihan Rutin:** Lengkap dengan transfer antar dompet, export **CSV/PDF**, mode privasi **Hide Saldo**, dan kunci **PIN 4 Digit + Biometrik**.
- **Bilingual 1-Tap (`ID | EN`):** Ganti bahasa antarmuka, satuan (`rb/jt` ↔ `k/M`), dan ocehan Kucing Oren secara instan.

## Menjalankan Lokal
```bash
npm install
npm run typecheck
npm test
npm start
```

## Build APK Android Otomatis
Workflow GitHub Actions di `.github/workflows/build-android-apk.yml` otomatis meng-compile **`CashMeow-v1.0.0.apk`** setiap kali ada push ke branch `main` dan mengunggahnya ke **GitHub Releases (`apk-latest`)** serta **Actions Artifacts**.

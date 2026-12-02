# Cash Flow

Aplikasi web manajemen keuangan pribadi berbasis **Next.js (App Router) + Tailwind CSS + Supabase (Auth + PostgreSQL)** yang mudah dan gratis di-deploy ke **Vercel** dan **Supabase Free Tier**.

## Fitur Utama
- **Autentikasi Email & Kata Sandi**: Daftar akun baru dan masuk dengan validasi.
- **Autentikasi Google Account**: Login sekali klik lewat Google OAuth (Supabase Auth).
- **Ringkasan & Laporan Langsung Setelah Masuk**:
  - Total saldo gabungan, pemasukan, pengeluaran, dan arus kas bersih.
  - Ringkasan saldo serta mutasi masuk/keluar per sumber akun (bank, e-wallet, tunai).
  - Grafik arus kas bulanan (6 bulan terakhir) dan rincian proporsi per kategori.
- **Pemilihan Sumber Akun Fleksibel**: Filter laporan ke satu rekening bank tertentu (mis. BCA atau Mandiri) atau lihat keseluruhan (**Semua Akun / Overall**).
- **Kategori Bebas**: Gunakan kategori bawaan atau tambah kategori baru kapan saja (baik di menu Akun & Kategori maupun langsung saat mencatat transaksi).
- **Mode Terang & Gelap**: Toggle tema yang tersimpan di browser.

## Menjalankan Secara Lokal

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Tanpa `.env.local`, aplikasi berjalan dalam **Mode Penyimpanan Lokal** di browser agar seluruh fitur tetap bisa diuji langsung.

## Deploy Gratis ke Vercel + Supabase

### 1. Siapkan Proyek Supabase (Gratis)
1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, salin isi berkas `supabase/schema.sql`, lalu jalankan (*Run*).
3. Salin **Project URL** dan **anon public key** dari **Project Settings > API**.

### 2. Aktifkan Login Google Account (Opsional untuk OAuth)
1. Buat kredensial OAuth 2.0 Web Application di [Google Cloud Console](https://console.cloud.google.com).
2. Masukkan Authorized Redirect URI milik Supabase:
   `https://<project-ref>.supabase.co/auth/v1/callback`
3. Di Supabase Dashboard, buka **Authentication > Providers > Google**, aktifkan provider, lalu tempel **Client ID** dan **Client Secret**.
4. Di **Authentication > URL Configuration**, tambahkan URL aplikasi Vercel Anda (mis. `https://cash-flow.vercel.app/**`) ke daftar **Redirect URLs**.

### 3. Deploy ke Vercel (Gratis)
1. Push repositori ini ke GitHub.
2. Impor proyek ke [Vercel](https://vercel.com).
3. Tambahkan Environment Variables di Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**.

## Aplikasi Mobile Android (Google Play Store)
Proyek ini sudah dikonfigurasi menggunakan **Capacitor Android** (`com.cashflow.app`) yang siap di-build menjadi file `.aab` untuk Google Play Store.

- Sinkronkan perubahan web ke proyek Android:
  ```bash
  npm run build:mobile
  ```
- Buka proyek Android di Android Studio:
  ```bash
  npm run cap:open
  ```
- Lihat panduan lengkap signing keystore, build `.aab` (lokal atau via GitHub Actions), dan upload ke Play Console di [PLAYSTORE_GUIDE.md](PLAYSTORE_GUIDE.md).

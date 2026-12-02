# Panduan Build & Upload Cash Flow ke Google Play Store

Aplikasi Android **Cash Flow** (`com.cashflow.app`) sudah dikonfigurasi menggunakan **Capacitor** di atas aplikasi Next.js dengan dukungan mode offline (penyimpanan lokal perangkat), mode cloud Supabase, Google OAuth via Chrome Custom Tabs (`com.cashflow.app://auth/callback`), adaptive icon, splash screen, status bar adaptif tema terang/gelap, dan penanganan tombol Back Android.

---

## 1. Spesifikasi Android yang Sudah Terpasang
- **Application ID (Package Name)**: `com.cashflow.app`
- **Min SDK**: API 24 (Android 7.0)
- **Target & Compile SDK**: API 36 (memenuhi syarat terbaru Google Play Store)
- **Versi awal**: `versionCode = 1`, `versionName = "1.0.0"`
- **Optimasi Release**: `minifyEnabled true` & `shrinkResources true` (R8/ProGuard)
- **Kebijakan Privasi**: Halaman `/privacy` sudah tersedia di dalam aplikasi dan siap di-host di domain web Anda (mis. `https://nama-domain-anda.vercel.app/privacy`).

---

## 2. Mengaktifkan Google OAuth di Android (Jika Pakai Supabase Cloud)
Jika Anda mengisi `.env.local` (atau GitHub Secrets) dengan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`:
1. Buka **Supabase Dashboard > Authentication > URL Configuration**.
2. Pada **Redirect URLs**, tambahkan:
   ```
   com.cashflow.app://auth/callback
   ```
3. Pastikan provider Google sudah aktif di **Authentication > Providers > Google**.

---

## 3. Cara Build File `.aab` (Android App Bundle) untuk Play Store

### Opsi A — Otomatis di Cloud lewat GitHub Actions (Tanpa Install Android Studio)
Karena repositori ini sudah dilengkapi workflow [`.github/workflows/android-release.yml`](.github/workflows/android-release.yml), Anda dapat menghasilkan file `.aab` bertanda tangan langsung di GitHub:
1. Buat keystore upload sekali saja (di komputer yang memiliki Java/JDK atau lewat GitHub/Linux):
   ```bash
   keytool -genkey -v -keystore cashflow-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias cashflow
   ```
2. Konversi `cashflow-release.jks` ke base64 (misal di PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("cashflow-release.jks"))`).
3. Tambahkan **Repository Secrets** di GitHub (`Settings > Secrets and variables > Actions`):
   - `ANDROID_KEYSTORE_BASE64`: hasil base64 dari `cashflow-release.jks`
   - `ANDROID_KEYSTORE_PASSWORD`: password keystore Anda
   - `ANDROID_KEY_ALIAS`: `cashflow`
   - `ANDROID_KEY_PASSWORD`: password key Anda
   - *(Opsional untuk Cloud Supabase)* `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Buka tab **Actions > Android Play Store Release (.aab) > Run workflow**, lalu unduh artifact `.aab` yang dihasilkan.

### Opsi B — Build Lokal di PC Windows dengan Android Studio
1. Pasang **Android Studio** (termasuk Android SDK & JDK bawaan).
2. Sinkronkan kode web terbaru ke proyek Android:
   ```bash
   npm run build:mobile
   ```
3. Salin `android/keystore.properties.example` menjadi `android/keystore.properties` lalu isi path dan password keystore `.jks` Anda.
4. Build `.aab` lewat terminal:
   ```bash
   cd android
   .\gradlew.bat bundleRelease
   ```
   Atau buka folder `android/` di Android Studio (`npm run cap:open`), lalu pilih **Build > Generate Signed Bundle / APK > Android App Bundle**.
5. File `.aab` siap upload akan berada di:
   `android/app/build/outputs/bundle/release/app-release.aab`

---

## 4. Checklist Upload di Google Play Console
1. **Daftar Akun Developer Google Play** (biaya registrasi satu kali US$25).
2. **Buat Aplikasi Baru**:
   - Nama: **Cash Flow**
   - Bahasa default: **Indonesia**
   - Kategori: **Keuangan (Finance)** / Gratis.
3. **App Content (Wajib sebelum rilis)**:
   - **Privacy Policy**: Masukkan URL halaman `/privacy` dari web Anda (mis. `https://domain-anda.vercel.app/privacy`).
   - **Data Safety**:
     - Jika mode lokal saja: nyatakan aplikasi tidak mengumpulkan/membagikan data pengguna ke server.
     - Jika menggunakan Supabase Cloud: nyatakan mengumpulkan *Email & Nama* (untuk autentikasi akun) dan *Data Keuangan Buatan Pengguna* (untuk sinkronisasi catatan), tidak dibagikan ke pihak ketiga, terenkripsi saat transit (HTTPS).
   - **App Access**: Jika login diperlukan untuk melihat dashboard, sediakan instruksi tombol *"Coba Langsung dengan Akun Uji Lokal"* (atau akun demo email) untuk tim reviewer Google Play.
   - **Financial Features Declaration**: Deklarasikan sebagai aplikasi pencatat keuangan pribadi (*Personal finance tracker / budgeting ledger*), bukan layanan pinjaman, perbankan, atau investasi.
4. **Store Listing**:
   - Ikon 512x512 px (bisa pakai `assets/icon-only.png` setelah resize ke 512x512).
   - Feature Graphic 1024x500 px dan minimal 2 screenshot ponsel (bisa diambil dari Chrome DevTools mode Mobile atau emulator Android).
5. **Upload Release**:
   - Mulai dari **Internal Testing** (atau **Closed Testing** — wajib 12 tester selama 14 hari untuk akun developer personal baru sebelum akses Production), lalu unggah `app-release.aab`.

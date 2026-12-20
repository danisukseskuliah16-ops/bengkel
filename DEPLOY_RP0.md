# Panduan Local hingga Live Rp 0 (Nol Kartu) + APK Android

Dokumen ini memandu deployment **E-Bengkel DPRD Kota Surabaya** (Laravel Rust) tanpa kartu kredit/debit.

---

## 1. Setup Lokal (Windows)
1. Buka **Visual Studio Installer** -> **Modify** pada *Visual Studio Community 2026* -> centang **Desktop development with C++** (pastikan **Windows 11 SDK** atau **10 SDK** ikut tercentang).
2. Jika saat `cargo build` muncul bentrok `C:\laragon\bin\git\usr\bin\link.exe`, buat file `.cargo/config.local.toml` (sudah di-`.gitignore`):
   ```toml
   [target.x86_64-pc-windows-msvc]
   linker = "C:\\Program Files\\Microsoft Visual Studio\\18\\Community\\VC\\Tools\\MSVC\\14.51.36231\\bin\\Hostx64\\x64\\link.exe"
   ```
3. Siapkan PostgreSQL (bisa pakai **Supabase Free** langsung agar lokal tidak perlu install Postgres!).
4. Salin `.env.example` ke `.env`, isi `DATABASE_URL` dan generate `APP_KEY`:
   ```powershell
   Copy-Item .env.example .env
   laravel key:generate
   ```
5. Jalankan migrasi, seed data bersih 27 kendaraan RKBMD 2026 + 3 bengkel placeholder + 5 akun, lalu jalankan test:
   ```powershell
   laravel migrate:fresh --seed
   cargo test
   laravel dev
   ```
   *Akun awal (login dengan username):*
   - `admin1`, `admin2` (Admin DPRD — pantau transaksi servis & kelola master data)
   - `bengkel1`, `bengkel2`, `bengkel3` (PIC Bengkel — input & kerjakan servis unit)
   - Password awal dari `SEED_DEFAULT_PASSWORD` (default dev `GantiPassword2026!`) -> **wajib segera diganti di menu Kelola Akun**.

---

## 2. Setup Supabase Free (Rp 0, Nol Kartu)
1. Buat project gratis di Supabase (pilih region **Singapore**).
2. Ambil connection string PostgreSQL (**Session pooler** atau **Direct**, tambahkan `?sslmode=require&statement_cache_capacity=0` jika lewat pooler transaction mode).
3. Buka menu **Storage** -> buat bucket baru bernama **`evidences`**, set sebagai **Private** (bukan public!).
4. Buka **Project Settings -> API** -> salin `Project URL` (`SUPABASE_URL`) dan `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`).
   - *Catatan:* proyek Supabase free akan **auto-pause** setelah 7 hari tanpa traffic (data tetap aman, bisa unpause 1 klik dari dashboard).

---

## 3. Build Image di GitHub Actions -> GHCR (Anti-OOM!)
Render Free hanya punya **512 MB RAM**, jadi **jangan compile Rust langsung di Render**.
1. Push folder `app/` ini ke repository GitHub Anda.
2. Pastikan workflow `.github/workflows/deploy-image.yml` berjalan sukses dan menghasilkan package `ghcr.io/<username>/<repo>:latest`.
3. Di halaman Package GitHub -> **Package settings** -> set visibility ke **Public** agar Render Free bisa pull tanpa token (kode aplikasi sudah terpisah dari secret `.env`).

---

## 4. Deploy ke Render Free (Rp 0, Nol Kartu)
1. Buat **New -> Web Service -> Existing Image** di Render, isi image URL `ghcr.io/<username>/<repo>:latest`, pilih plan **Free**, region **Singapore**.
2. Health check path: **`/up`**.
3. Masukkan environment variables sesuai `render.yaml` (`APP_KEY`, `APP_URL`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SEED_DEFAULT_PASSWORD`, dll).
4. Setelah live pertama kali, jalankan seeder sekali lewat Shell Render (atau jalankan lokal dengan `DATABASE_URL` diarahkan ke Supabase):
   ```sh
   ./app db:seed --force
   ```

---

## 5. Bungkus Jadi File `.apk` Android (1 Kodebase!)
1. Setelah URL HTTPS live (mis. `https://e-bengkel-dprd.onrender.com`), buka **PWABuilder** (https://www.pwabuilder.com/) atau pakai **Bubblewrap CLI**:
   ```sh
   npx @bubblewrap/cli init --manifest https://URL-RENDER-ANDA/manifest.webmanifest
   npx @bubblewrap/cli build
   ```
2. Kirim file `.apk` langsung ke HP Android 2 petugas DPRD dan 3 PIC bengkel (sideload, **Rp 0** tanpa biaya Google Play \$25).

> **Catatan Produksi Resmi:** Setelah tahap demo/uji coba selesai dan masuk operasional resmi/audit SPJ DPRD Kota Surabaya, migrasi ke server resmi **Diskominfo Surabaya** / VPS instansi untuk backup otomatis harian dan SLA penuh.

# KosKu

Aplikasi web manajemen kos (studi kasus **SK-08**) berbasis fullstack **Next.js 16 (App Router)** untuk pengelolaan kamar dan fasilitas, pengajuan sewa tanpa KTP/NIK, tagihan bulanan, verifikasi pembayaran, penanganan keluhan 3 role (**Admin**, **Pengelola**, **Penyewa**), serta proses check-out dan pengembalian deposit.

- **Tim** : [Nama Tim Berbasis Teknologi — beda dari nama aplikasi "KosKu"]
- **Kelompok** : Kelompok 2
- **Live** : [https://nama-project.vercel.app — isi setelah deploy Vercel]
- **Repository** : https://github.com/RezkyRizqullah24/pw2026-kosku
- **Mentor** : Kang Hilman

---

## Anggota & Pembagian Fitur

Pembagian kerja dilakukan secara *end-to-end* per fitur (tampilan, logika server/API, sampai model Prisma).

| Nama | NPM | Peran | Fitur yang Dipegang |
| :--- | :--- | :--- | :--- |
| Rezky Rizqullah | 243040037 | Ketua (Lead) | **Fitur 1:** Fondasi repo/DB/seed, autentikasi & role (Better Auth), layout publik & sidebar 3 role, beranda, `/tentang`, `not-found.js`, data penyewa Admin (`/admin/penyewa`), dan deploy awal Vercel |
| Fauzan Muhammad Luthfi | 243040043 | Anggota | **Fitur 2:** CRUD kamar & fasilitas, upload foto kamar ke Supabase Storage, katalog `/kamar`, detail `/kamar/[id]`, REST API `/api/kamar`, cuaca Open-Meteo |
| Muhammad Alvis Rafiffawaz | 243040046 | Anggota | **Fitur 3:** Pengajuan sewa tanpa KTP (`tanggal_lahir`, `tgl_masuk`, `durasi_bulan`), verifikasi Admin, timer booking 1–2 jam + auto-batal server, kontrak & berita acara serah terima kunci, REST API `/api/sewa` & uji Postman |
| Nugraha Putra Juliansyah | 243040036 | Anggota | Belum dipilih (pilih Fitur 2, 4, 5) |
| Rizki Anugerah | 243040061 | Anggota | Fitur 5 |

### Slot Fitur 2–5 (Belum Di-assign)
- ~~**Fitur 2:** CRUD kamar & fasilitas, katalog, detail, dan API publik.~~ *(Diambil oleh Fauzan Muhammad Luthfi)*
- ~~**Fitur 3:** Pengajuan sewa tanpa KTP (`tanggal_lahir`, `tgl_masuk`, `durasi_bulan`), verifikasi Admin, timer booking 1–2 jam + auto-batal server, kontrak & berita acara serah terima kunci, REST API `/api/sewa` & uji Postman.~~ *(Diambil oleh Muhammad Alvis Rafiffawaz)*
- **Fitur 4:** Tagihan awal (deposit + bulan 1) & bulanan anti-duplikasi, status `TERLAMBAT` lewat 2 hari, upload & verifikasi bukti transfer (Supabase Storage), ringkasan `/admin`, opsional export PDF.
- **Fitur 5:** Keluhan 3 role (`/penyewa/keluhan`, rekap mingguan `/admin/keluhan`, penanganan `/pengelola`), check-out & perhitungan deposit, REST API `/api/keluhan` & uji Postman.

---

## Akun Demo

Khusus untuk keperluan demo dan pengujian (bukan password pribadi).

| Role | Nama Akun | Email | Password | Dashboard |
| :--- | :--- | :--- | :--- | :--- |
| `ADMIN` | Admin KosKu | `admin@demo.id` | `PasswordDemo123!` | `/admin` |
| `PENGELOLA` | Pengelola KosKu | `pengelola@demo.id` | `PasswordDemo123!` | `/pengelola` |
| `PENYEWA` | Budi Santoso | `penyewa@demo.id` | `PasswordDemo123!` | `/penyewa` *(sewa aktif `KTR-2026-001`, kamar `A-101`)* |

---

## Status Progres Saat Ini

- **Selesai (PR #1 — merged ke `main`):** Inisialisasi Next.js 16 (`src/`), instalasi dependensi, konfigurasi Prisma ORM v6.19.3 & Better Auth, skema 11 tabel PostgreSQL (tanpa NIK/foto KTP, diganti `tanggal_lahir`), migrasi `20261218090518_init_skema_kos`, `prisma/seed.mjs` (10 kamar, 8 fasilitas, 3 akun demo), `.env.example`, dan `.gitignore`.
- **Selesai (PR #2 — branch `feat/auth-dan-layout`):** Helper proteksi server (`auth-helper.js`), `TombolLogout.js`, `/login`, `/register`, `Navbar` & `Footer`, `SidebarDashboard`, layout proteksi & placeholder 3 role (`/admin`, `/penyewa`, `/pengelola`), beranda `/`, `/tentang`, `not-found.js`, serta `/admin/penyewa` (pencarian, pagination, `loading.js`, `error.js`).
- **Berjalan (branch `feat/pengajuan-dan-sewa` — Fitur 3):** Helper validasi Zod & auto-batal booking server (`sewa-helper.js`, `sewa-server.js`), REST API `/api/sewa` & `/api/sewa/[id]` (GET/POST/PATCH/DELETE), serta halaman penyewa `/penyewa/ajukan` (form tanpa KTP & countdown timer booking 1–2 jam).
- **Berikutnya:** Halaman Admin `/admin/sewa` (verifikasi, kontrak, & serah terima kunci), deploy awal ke Vercel, pengerjaan paralel Fitur 2, 4, 5, integrasi API publik, koleksi Postman di `docs/`, dan ekspor gambar `docs/erd.png`.

---

## ERD

![ERD](docs/erd.png)

*(Catatan: file `docs/erd.png` akan diunggah setelah ekspor diagram final dari skema 11 tabel.)*

Ringkasan skema database (**11 tabel + 6 enum PostgreSQL** di `prisma/schema.prisma`):
- **4 tabel Better Auth:** `user` (dengan kolom `role`, default `PENYEWA`), `session`, `account`, `verification`.
- **7 tabel domain KosKu:** `penyewa` (tanpa NIK/KTP), `fasilitas`, `kamar` (relasi **many-to-many** dengan `fasilitas`), `sewa`, `tagihan` (unique gabungan `sewa_id` + `periode`), `pembayaran`, `keluhan`.
- **6 enum:** `StatusKamar`, `StatusSewa`, `JenisTagihan`, `StatusTagihan`, `StatusVerifikasi`, `StatusKeluhan`.

---

## Tech Stack & API Publik

- **Framework & Bahasa:** Next.js 16.5.3 (App Router dengan folder `src/`), React, JavaScript
- **Styling & Ikon:** Tailwind CSS, Lucide React (tanpa Bootstrap dan tanpa template dashboard jadi)
- **Database & ORM:** PostgreSQL di Supabase (Transaction Pooler port `6543` + `?pgbouncer=true` & Session Pooler/Direct port `5432`), Prisma ORM v6.19.3
- **Cloud Storage:** Supabase Storage *(direncanakan untuk foto kamar, bukti bayar, dan foto keluhan)*
- **Autentikasi & Validasi:** Better Auth (email/password ter-hash + cek role di server), Zod
- **Deploy & Pengujian API:** Vercel, Postman (koleksi diekspor ke `docs/`)
- **API Publik:** [Open-Meteo](https://open-meteo.com) (cuaca sekitar kos), diambil di Server Component `src/app/kamar/[id]/Cuaca.js` dengan `loading.js` & `error.js`

---

## Struktur Folder

```text
pw2026-kosku/
├── docs/                           # ERD (erd.png) & koleksi Postman
├── prisma/
│   ├── schema.prisma               # 11 model + 6 enum PostgreSQL
│   ├── migrations/                 # Riwayat migrasi database (ikut di-commit)
│   └── seed.mjs                    # Seed 10 kamar, 8 fasilitas, 3 akun demo
├── src/
│   ├── app/
│   │   ├── (auth)/                 # /login & /register
│   │   ├── admin/                  # Layout proteksi ADMIN, dashboard, /admin/penyewa & /admin/sewa
│   │   ├── pengelola/              # Layout proteksi PENGELOLA & panel keluhan
│   │   ├── penyewa/                # Layout proteksi PENYEWA, dashboard & /penyewa/ajukan [Fitur 3]
│   │   ├── kamar/                  # [Fitur 2] Katalog & detail kamar [id]
│   │   ├── tentang/                # Halaman informasi & aturan singkat
│   │   ├── api/
│   │   │   ├── auth/[...all]/      # Route Handler Better Auth
│   │   │   └── sewa/               # [Fitur 3] Route Handler REST API sewa & [id]
│   │   ├── layout.js               # Root layout
│   │   ├── page.js                 # Beranda publik KosKu
│   │   └── not-found.js            # Custom 404
│   ├── components/                 # Navbar, NavbarClient, Footer, SidebarDashboard, TombolLogout, sewa/
│   └── lib/                        # prisma.js, auth.js, auth-client.js, auth-helper.js, sewa-helper.js, sewa-server.js
├── .env.example                    # Template nama variabel environment (tanpa nilai)
├── .gitignore
└── README.md
```

---

## Cara Menjalankan di Lokal

1. **Clone repository & masuk ke folder proyek:**
   ```bash
   git clone [https://github.com/RezkyRizqullah24/pw2026-kosku.git](https://github.com/RezkyRizqullah24/pw2026-kosku.git)
   cd pw2026-kosku
   ```
2. **Install dependensi:**
   ```bash
   npm install
   ```
3. **Siapkan environment variable:**
   Salin `.env.example` menjadi `.env`, lalu isi nilainya (jangan pernah commit `.env`):
- `DATABASE_URL` — connection string Transaction Pooler Supabase (port `6543` + `?pgbouncer=true`)
- `DIRECT_URL` — connection string Session Pooler / Direct Supabase (port `5432`)
- `BETTER_AUTH_SECRET` — generate baru dengan `npx auth secret`
- `BETTER_AUTH_URL` — `http://localhost:3000` (untuk lokal)
- `NEXT_PUBLIC_SUPABASE_URL` — URL proyek Supabase
- `SUPABASE_SERVICE_ROLE_KEY` — kunci rahasia Supabase untuk upload file (khusus server)
4. **Generate Prisma Client:**
   ```bash
   npx prisma generate
   ```
   *(Skema & seed awal sudah aktif di database Supabase tim. Jika memakai database lokal/baru yang masih kosong, jalankan `npx prisma migrate deploy` lalu `node prisma/seed.mjs`.)*
5. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

---

## Aturan Git Tim

- Dilarang push langsung ke `main`.
- Buat branch terpisah untuk tiap fitur dengan format `feat/nama-fitur`, `fix/...`, `docs/...`, atau `chore/...`.
- Buka Pull Request ke `main` dan minta review minimal **1 anggota lain** sebelum merge.
- Gunakan pesan commit yang jelas (contoh: `feat: tambah live search di halaman katalog`).
- Setiap selesai menarik perubahan skema Prisma, jalankan `npx prisma generate`.
- Target kontribusi per anggota: minimal **10 commit** tersebar di beberapa hari dan minimal **2 PR merged** atas akun GitHub masing-masing.

---

## AI Log

Catatan seluruh penggunaan AI zona kuning oleh anggota tim.

| Tanggal | Anggota | Tool | Untuk apa | File / fitur |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-18 | Rezky Rizqullah | Gemini | Bantuan halaman data Penyewa dengan loading skeleton, dan error codingan | `src/app/admin/penyewa/page.js`, `loading.js` |
| 2026-12-18 | Rezky Rizqullah | Gemini | Penyusunan struktur awal README.md | `README.md` |
| 2026-12-18 | Muhammad Alvis Rafiffawaz | Gemini | Helper validasi Zod, auto-batal booking server (tahan `MENUNGGU_VERIFIKASI` & `LUNAS`), dan Route Handler REST API sewa (`GET`/`POST`/`PATCH`/`DELETE`) | `src/lib/sewa-helper.js`, `src/lib/sewa-server.js`, `src/app/api/sewa/route.js`, `src/app/api/sewa/[id]/route.js` |
| 2026-12-18 | Muhammad Alvis Rafiffawaz | Gemini | Brainstorming halaman pengajuan sewa tanpa KTP, komponen form, daftar riwayat sewa, dan countdown timer booking 1–2 jam | `src/app/penyewa/ajukan/page.js`, `src/components/sewa/*` |
| 2026-12-18 | Muhammad Alvis Rafiffawaz | Gemini | Brainstorming untuk verifikasi dan validasi coding| `app/admin/sewa/[id]/*`, `src/components/sewa/*` |
| 2026-12-19 | Rizki Anugerah | Claude | Validasi Zod dan cek syarat pengajuan keluhan | `src/lib/keluhan-helper.js`, `src/lib/keluhan-server.js` |
| 2026-12-19 | Rizki Anugerah | Claude | Route Handler REST API keluhan (GET, POST) | `src/app/api/keluhan/route.js` |
| 2026-12-19 | Rizki Anugerah | Claude | Halaman keluhan penyewa (form, riwayat, loading, error) | `src/app/penyewa/keluhan/*`, `src/components/keluhan/FormKeluhan.js` |
| 2026-12-19 | Rizki Anugerah | Claude | REST API detail keluhan (GET, PATCH alur status, DELETE) dan aturan transisi status | `src/app/api/keluhan/[id]/route.js`, `src/lib/keluhan-helper.js` |
| 2026-12-19 | Rizki Anugerah | Claude | Halaman admin verifikasi dan rekap keluhan (daftar, filter status, aksi) | `src/app/admin/keluhan/*`, `src/components/keluhan/AksiKeluhanAdmin.js` |
| 2026-12-19 | Rizki Anugerah | Claude | Dashboard pengelola penanganan keluhan (filter status/kamar, aksi proses dan selesai) | `src/app/pengelola/page.js`, `src/components/keluhan/AksiKeluhanPengelola.js` |
| 2027-01-01 | Fauzan Muhammad Luthfi | Claude | Validasi kamar dan fasilitas | `src/lib/kamar-helper.js` |
| 2027-01-01 | Fauzan Muhammad Luthfi | Claude | Katalog dan detail kamar | `src/app/kamar/*`, `src/components/DaftarKamar.js` |
| 2027-01-02 | Fauzan Muhammad Luthfi | Claude | CRUD kamar & fasilitas admin, upload foto | `src/app/admin/kamar/*`, `src/components/FormKamar.js`, `TombolHapus.js`, `KelolaFasilitas.js`, `src/lib/foto-kamar.js` |
| 2027-01-02 | Fauzan Muhammad Luthfi | Claude | REST API kamar dan panduan tes Postman | `src/app/api/kamar/*`, `src/lib/api-kamar.js` |
| 2027-01-02 | Fauzan Muhammad Luthfi | Claude | Info cuaca, loading, dan error | `src/app/kamar/[id]/*` |

---

## Fitur Eksplorasi yang Diklaim

*(Belum ada yang diklaim aktif — bonus baru diklaim lengkap dengan lokasi kodenya setelah fitur wajib A–G tuntas dan berjalan di URL live Vercel.)*

- **Upload gambar (Supabase Storage)** — *direncanakan* di Fitur 2 (foto kamar), Fitur 4 (bukti bayar), dan Fitur 5 (foto keluhan).
- **Laporan PDF (`react-pdf` / `jsPDF`)** — *direncanakan* di Fitur 3/4 (rekap tagihan/keluhan atau kontrak sewa).
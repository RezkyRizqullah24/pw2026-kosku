/**
 * src/lib/sewa-helper.js
 * Kumpulan konstanta, helper tanggal/format, dan skema validasi Zod untuk Fitur 3:
 * Pengajuan Sewa (tanpa KTP), Timer Booking 1-2 Jam, Kontrak & BA Serah Terima Kunci.
 *
 * File ini sengaja tidak mengimpor Prisma atau fs sehingga aman dipakai
 * baik di sisi server (Route Handler / Server Component) maupun client (form React).
 */

import { z } from "zod";

// Default durasi penahanan kamar setelah pengajuan disetujui Admin (Aturan Bisnis #3: 1-2 jam)
export const BATAS_BOOKING_JAM_DEFAULT = 2;

// Label dan class Tailwind untuk badge setiap status di enum StatusSewa (schema.prisma)
export const LABEL_STATUS_SEWA = {
  MENGAJUKAN: {
    label: "Menunggu Konfirmasi",
    warna: "bg-amber-100 text-amber-800 border-amber-200",
  },
  DISETUJUI: {
    label: "Disetujui (Menunggu Pembayaran)",
    warna: "bg-blue-100 text-blue-800 border-blue-200",
  },
  DITOLAK: {
    label: "Ditolak",
    warna: "bg-red-100 text-red-800 border-red-200",
  },
  AKTIF: {
    label: "Sewa Aktif",
    warna: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  SELESAI: {
    label: "Selesai (Check-out)",
    warna: "bg-slate-100 text-slate-700 border-slate-200",
  },
  BATAL: {
    label: "Dibatalkan",
    warna: "bg-zinc-100 text-zinc-600 border-zinc-200",
  },
};

/**
 * Mengubah objek Date apa pun (mis. timestamp UTC dari server) menjadi string "YYYY-MM-DD"
 * sesuai zona waktu WIB (Asia/Jakarta).
 * Dipakai untuk nilai default tglKontrak dan jatuhTempo (@db.Date) agar tanggal tidak mundur 1 hari.
 */
export function tanggalJakarta(tanggal = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(tanggal));
}

/**
 * Mengambil tanggal hari ini dalam format "YYYY-MM-DD" sesuai waktu WIB (Asia/Jakarta).
 * Mencegah bug selisih tanggal karena server Vercel biasanya berjalan di zona waktu UTC.
 */
export function hariIniJakarta() {
  return tanggalJakarta(new Date());
}

/**
 * Mengubah string "YYYY-MM-DD" dari input date menjadi objek Date UTC (00:00:00.000Z).
 * Kolom @db.Date di Prisma membaca bagian tanggal UTC.
 * Mengembalikan null jika format salah atau tanggal fiktif (mis. "2026-02-30").
 */
export function parseTanggalDateOnly(nilai) {
  if (typeof nilai !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) {
    return null;
  }

  const tanggal = new Date(`${nilai}T00:00:00.000Z`);

  // Cek ulang tanggal hasil parsing agar kasus seperti "2026-02-30" (otomatis jadi 2 Mar) tertolak
  if (Number.isNaN(tanggal.getTime()) || tanggal.toISOString().slice(0, 10) !== nilai) {
    return null;
  }

  return tanggal;
}

/**
 * Menghitung batas waktu kedaluwarsa booking dari sekarang + jumlah jam (default 2 jam).
 * Dipakai saat Admin menyetujui pengajuan sewa (status MENGAJUKAN -> DISETUJUI).
 */
export function hitungBookingExpiredAt(durasiJam = BATAS_BOOKING_JAM_DEFAULT) {
  return new Date(Date.now() + durasiJam * 60 * 60 * 1000);
}

/**
 * Menghitung perkiraan tanggal akhir sewa (tglMasuk + durasiBulan).
 * Menangani kasus akhir bulan (mis. 31 Jan + 1 bulan -> 28 Feb, bukan 3 Mar).
 */
export function hitungTglSelesai(tglMasuk, durasiBulan) {
  const tanggal = new Date(tglMasuk);
  const hariAwal = tanggal.getUTCDate();

  tanggal.setUTCDate(1);
  tanggal.setUTCMonth(tanggal.getUTCMonth() + Number(durasiBulan));

  // Hari ke-0 pada bulan berikutnya = hari terakhir pada bulan tujuan
  const hariTerakhirBulan = new Date(
    Date.UTC(tanggal.getUTCFullYear(), tanggal.getUTCMonth() + 1, 0)
  ).getUTCDate();

  tanggal.setUTCDate(Math.min(hariAwal, hariTerakhirBulan));
  return tanggal;
}

/**
 * Membuat nomor kontrak unik mengikuti pola seed.mjs (contoh: "KTR-2026-001").
 * Memakai sewaId (auto increment) supaya unik dan aman untuk constraint @unique no_kontrak.
 */
export function buatNoKontrak(sewaId, tglKontrak = new Date()) {
  const tahun = new Date(tglKontrak).getUTCFullYear();
  const urut = String(sewaId).padStart(3, "0");
  return `KTR-${tahun}-${urut}`;
}

/**
 * Memformat angka nominal ke format Rupiah (contoh: 1500000 -> "Rp1.500.000").
 */
export function formatRupiah(nominal) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(nominal) || 0);
}

/**
 * Memformat tanggal @db.Date ke format Indonesia (contoh: "20 Desember 2026").
 * timeZone: "UTC" wajib agar tampilan selalu cocok dengan tanggal yang tersimpan di database.
 */
export function formatTanggalIndo(tanggal) {
  if (!tanggal) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(tanggal));
}

/**
 * Mengubah ZodError menjadi objek datar { namaField: "pesan error" }
 * agar mudah ditampilkan di form React maupun dicek saat testing Postman.
 * Membaca zodError.issues sehingga kompatibel dengan Zod v3 dan Zod v4.
 */
export function formatErrorZod(zodError) {
  const errors = {};
  for (const issue of zodError.issues) {
    const key = String(issue.path[issue.path.length - 1] ?? "umum");
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

// --- Skema Validasi Zod untuk Pengajuan Sewa (POST /api/sewa) ---

const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Tanggal masuk wajib berformat YYYY-MM-DD dan tidak boleh sebelum hari ini (WIB)
const skemaTglMasuk = z
  .string()
  .trim()
  .refine((val) => parseTanggalDateOnly(val) !== null, "Tanggal masuk wajib berformat YYYY-MM-DD yang valid.")
  .refine((val) => val >= hariIniJakarta(), "Tanggal masuk tidak boleh di masa lalu.");

// Profil penyewa sesuai revisi Planning v3.0: tanpa NIK & foto KTP, memakai tanggalLahir
export const skemaProfilPenyewa = z.object({
  nama: z.string().trim().min(2, "Nama lengkap wajib diisi (minimal 2 karakter)."),
  tanggalLahir: z
    .string()
    .trim()
    .refine((val) => parseTanggalDateOnly(val) !== null, "Tanggal lahir wajib berformat YYYY-MM-DD yang valid.")
    .refine((val) => val <= hariIniJakarta(), "Tanggal lahir tidak boleh melebihi hari ini."),
  noHp: z
    .string()
    .trim()
    .refine((val) => {
      const digit = val.replace(/\D/g, "");
      return digit.length >= 8 && digit.length <= 15;
    }, "Nomor HP harus terdiri dari 8 sampai 15 digit angka."),
  email: z.string().trim().refine((val) => regexEmail.test(val), "Format email tidak valid."),
  alamatAsal: z.string().trim().min(5, "Alamat asal wajib diisi dengan lengkap."),
  kontakDarurat: z.string().trim().min(5, "Kontak darurat wajib diisi (nama & nomor telepon)."),
  pekerjaan: z.string().trim().min(2, "Pekerjaan wajib diisi."),
});

// Skema dasar pengajuan sewa (dipakai bila akun penyewa sudah pernah punya baris di tabel penyewa)
export const skemaPengajuanSewaDasar = z.object({
  kamarId: z.coerce
    .number()
    .int("ID kamar harus berupa bilangan bulat.")
    .positive("Pilih kamar yang valid."),
  tglMasuk: skemaTglMasuk,
  durasiBulan: z.coerce
    .number()
    .int("Durasi sewa harus berupa angka bulat.")
    .min(1, "Durasi sewa minimal 1 bulan.")
    .max(24, "Durasi sewa maksimal 24 bulan."),
});

/**
 * Memvalidasi body request POST /api/sewa dengan Zod dan mengonversi
 * string tanggal menjadi objek Date UTC yang siap disimpan oleh Prisma.
 */
export function validasiPengajuanSewa(body, wajibProfilPenyewa = false) {
  if (!body || typeof body !== "object") {
    return { ok: false, errors: { umum: "Format body request tidak valid." } };
  }

  const skema = wajibProfilPenyewa
    ? skemaPengajuanSewaDasar.extend({ profilPenyewa: skemaProfilPenyewa })
    : skemaPengajuanSewaDasar;

  // Jika profilPenyewa wajib tetapi belum dikirim/bukan objek, jadikan objek kosong
  // supaya Zod mengembalikan daftar error lengkap untuk setiap field yang kurang.
  const payload = wajibProfilPenyewa
    ? {
        ...body,
        profilPenyewa:
          body.profilPenyewa && typeof body.profilPenyewa === "object"
            ? body.profilPenyewa
            : {},
      }
    : body;

  const hasil = skema.safeParse(payload);
  if (!hasil.success) {
    return { ok: false, errors: formatErrorZod(hasil.error) };
  }

  const { kamarId, tglMasuk, durasiBulan, profilPenyewa } = hasil.data;

  return {
    ok: true,
    errors: null,
    data: {
      kamarId,
      tglMasuk: parseTanggalDateOnly(tglMasuk),
      durasiBulan,
      profilPenyewa: profilPenyewa
        ? {
            ...profilPenyewa,
            tanggalLahir: parseTanggalDateOnly(profilPenyewa.tanggalLahir),
          }
        : null,
    },
  };
}

// --- Skema Validasi Zod untuk Aksi Lifecycle (PATCH /api/sewa/[id]) ---

// 1. Admin menyetujui pengajuan (timer booking 1-2 jam sesuai Aturan Bisnis #3)
const skemaSetujuiSewa = z.object({
  aksi: z.literal("SETUJUI"),
  durasiJamBooking: z.coerce
    .number()
    .int("Durasi booking harus bilangan bulat.")
    .min(1, "Durasi booking minimal 1 jam.")
    .max(2, "Durasi booking maksimal 2 jam.")
    .default(BATAS_BOOKING_JAM_DEFAULT),
});

// 2. Admin menolak pengajuan beserta alasan yang jelas
const skemaTolakSewa = z.object({
  aksi: z.literal("TOLAK"),
  alasanTolak: z
    .string()
    .trim()
    .min(5, "Alasan penolakan wajib diisi (minimal 5 karakter).")
    .max(500, "Alasan penolakan maksimal 500 karakter."),
});

// 3. Admin menerbitkan kontrak & tagihan AWAL (noKontrak/tglKontrak opsional -> auto-isi jika kosong)
const skemaTerbitkanKontrak = z.object({
  aksi: z.literal("TERBITKAN_KONTRAK"),
  noKontrak: z
    .string()
    .trim()
    .max(50, "Nomor kontrak maksimal 50 karakter.")
    .refine((val) => val === "" || val.length >= 3, "Nomor kontrak minimal 3 karakter.")
    .optional(),
  tglKontrak: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || parseTanggalDateOnly(val) !== null,
      "Tanggal kontrak wajib berformat YYYY-MM-DD yang valid."
    )
    .optional(),
});

// 4. Admin mencatat serah terima kunci & berita acara awal (sewa -> AKTIF, kamar -> TERISI)
const skemaSerahTerima = z.object({
  aksi: z.literal("SERAH_TERIMA"),
  jumlahKunci: z.coerce
    .number()
    .int("Jumlah kunci harus bilangan bulat.")
    .min(1, "Jumlah kunci minimal 1.")
    .max(10, "Jumlah kunci maksimal 10."),
  beritaAcara: z
    .string()
    .trim()
    .min(10, "Berita acara serah terima wajib diisi (minimal 10 karakter).")
    .max(2000, "Berita acara maksimal 2000 karakter."),
});

// 5. Pembatalan booking (alasan opsional)
const skemaBatalSewa = z.object({
  aksi: z.literal("BATAL"),
  alasanTolak: z
    .string()
    .trim()
    .max(500, "Alasan pembatalan maksimal 500 karakter.")
    .optional(),
});

// Peta nama aksi -> skema Zod agar pesan error tetap spesifik sesuai aksi yang dikirim
const PETA_SKEMA_PATCH_SEWA = {
  SETUJUI: skemaSetujuiSewa,
  TOLAK: skemaTolakSewa,
  TERBITKAN_KONTRAK: skemaTerbitkanKontrak,
  SERAH_TERIMA: skemaSerahTerima,
  BATAL: skemaBatalSewa,
};

/**
 * Memvalidasi body request PATCH /api/sewa/[id] sesuai field `aksi`.
 */
export function validasiAksiPatchSewa(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, errors: { umum: "Format body request tidak valid." } };
  }

  const aksi = typeof body.aksi === "string" ? body.aksi.trim().toUpperCase() : "";
  const skema = PETA_SKEMA_PATCH_SEWA[aksi];

  if (!skema) {
    return {
      ok: false,
      errors: {
        aksi: "Aksi tidak valid. Pilih: SETUJUI, TOLAK, TERBITKAN_KONTRAK, SERAH_TERIMA, atau BATAL.",
      },
    };
  }

  // Normalisasi nilai null atau string kosong pada field opsional agar default/optional Zod bekerja mulus
  const payload = {
    ...body,
    aksi,
    ...(aksi === "SETUJUI" &&
    (body.durasiJamBooking === "" || body.durasiJamBooking == null)
      ? { durasiJamBooking: undefined }
      : {}),
    ...(aksi === "TERBITKAN_KONTRAK"
      ? {
          noKontrak: body.noKontrak ?? undefined,
          tglKontrak: body.tglKontrak ?? undefined,
        }
      : {}),
    ...(aksi === "BATAL" && body.alasanTolak == null
      ? { alasanTolak: undefined }
      : {}),
  };

  const hasil = skema.safeParse(payload);
  if (!hasil.success) {
    return { ok: false, errors: formatErrorZod(hasil.error) };
  }

  return { ok: true, errors: null, data: hasil.data };
  
}
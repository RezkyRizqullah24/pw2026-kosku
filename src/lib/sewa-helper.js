/**
 * src/lib/sewa-helper.js
 * Kumpulan helper, konstanta, dan skema validasi Zod untuk Fitur 3:
 * Pengajuan Sewa (tanpa KTP), Timer Booking 1-2 Jam, Kontrak & BA Serah Terima Kunci.
 *
 * File ini aman diimpor di sisi server (Route Handler / Server Component)
 * maupun sisi client (form React) karena tidak mengimpor Prisma atau fs.
 */

import { z } from "zod";

// Default durasi penahanan kamar setelah pengajuan disetujui Admin (aturan bisnis: 1-2 jam)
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
 * Mengambil tanggal hari ini dalam format "YYYY-MM-DD" sesuai waktu WIB (Asia/Jakarta).
 * Mencegah bug selisih tanggal karena server Vercel biasanya berjalan di zona waktu UTC.
 */
export function hariIniJakarta() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Mengubah string "YYYY-MM-DD" dari input date menjadi Date UTC (00:00:00.000Z).
 * Kolom @db.Date di Prisma menyimpan tanggal berdasarkan komponen UTC.
 * Mengembalikan null jika format salah atau tanggal fiktif (mis. "2026-02-30").
 */
export function parseTanggalDateOnly(nilai) {
  if (typeof nilai !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nilai)) {
    return null;
  }

  const tanggal = new Date(`${nilai}T00:00:00.000Z`);
  if (Number.isNaN(tanggal.getTime()) || tanggal.toISOString().slice(0, 10) !== nilai) {
    return null;
  }

  return tanggal;
}

/**
 * Menghitung batas waktu kedaluwarsa booking dari sekarang + jam (default 2 jam).
 * Dipakai saat Admin menyetujui pengajuan sewa (status DISETUJUI).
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

  const hariTerakhirBulan = new Date(
    Date.UTC(tanggal.getUTCFullYear(), tanggal.getUTCMonth() + 1, 0)
  ).getUTCDate();

  tanggal.setUTCDate(Math.min(hariAwal, hariTerakhirBulan));
  return tanggal;
}

/**
 * Membuat nomor kontrak unik mengikuti pola seed.mjs (contoh: "KTR-2026-001").
 * Memakai sewaId (auto increment) supaya unik dan tidak bentrok di kolom @unique no_kontrak.
 */
export function buatNoKontrak(sewaId, tglKontrak = new Date()) {
  const tahun = new Date(tglKontrak).getUTCFullYear();
  const urut = String(sewaId).padStart(3, "0");
  return `KTR-${tahun}-${urut}`;
}

/**
 * Memformat angka ke Rupiah (contoh: 1500000 -> "Rp1.500.000").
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
 * timeZone: "UTC" wajib agar tampilan tidak bergeser akibat offset WIB.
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

// --- Skema Validasi Zod ---

const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validasi string tanggal YYYY-MM-DD yang tidak boleh di masa lalu (dipakai tglMasuk)
const skemaTglMasuk = z
  .string()
  .trim()
  .refine((val) => parseTanggalDateOnly(val) !== null, "Tanggal masuk wajib berformat YYYY-MM-DD yang valid.")
  .refine((val) => val >= hariIniJakarta(), "Tanggal masuk tidak boleh di masa lalu.");

// Validasi profil Penyewa versi Planning v3.0 (tanpa NIK & foto KTP, pakai tanggalLahir)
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

// Skema dasar pengajuan sewa (dipakai jika akun sudah punya profil Penyewa)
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
 * Mengubah ZodError menjadi objek datar { namaField: "pesan error" }
 * agar mudah ditampilkan per input di form React maupun dicek di Postman.
 * Memakai error.issues sehingga kompatibel dengan Zod v3 maupun Zod v4.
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

/**
 * Memvalidasi body request POST /api/sewa dengan Zod dan mengonversi
 * string tanggal menjadi Date UTC siap simpan ke Prisma.
 */
export function validasiPengajuanSewa(body, wajibProfilPenyewa = false) {
  if (!body || typeof body !== "object") {
    return { ok: false, errors: { umum: "Format body request tidak valid." } };
  }

  const skema = wajibProfilPenyewa
    ? skemaPengajuanSewaDasar.extend({ profilPenyewa: skemaProfilPenyewa })
    : skemaPengajuanSewaDasar;

  // Pastikan profilPenyewa berupa objek kosong saat wajib tetapi belum dikirim,
  // sehingga Zod menampilkan pesan error per field yang hilang secara lengkap.
  const payload = wajibProfilPenyewa
    ? { ...body, profilPenyewa: body.profilPenyewa && typeof body.profilPenyewa === "object" ? body.profilPenyewa : {} }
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
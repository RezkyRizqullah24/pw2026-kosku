/**
 * src/lib/keluhan-helper.js
 * Konstanta dan validasi Zod untuk keluhan penyewa (Fitur 5).
 */

import { z } from "zod";

export const KATEGORI_KELUHAN = [
  "LISTRIK",
  "AIR",
  "KEBERSIHAN",
  "FASILITAS",
  "KEAMANAN",
  "LAINNYA",
];

export const LABEL_KATEGORI_KELUHAN = {
  LISTRIK: "Listrik",
  AIR: "Air",
  KEBERSIHAN: "Kebersihan",
  FASILITAS: "Fasilitas Kamar",
  KEAMANAN: "Keamanan",
  LAINNYA: "Lainnya",
};

export const LABEL_STATUS_KELUHAN = {
  DIAJUKAN: "Diajukan",
  DITOLAK: "Ditolak",
  TEREKAP: "Terekap",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
};

const skemaKeluhan = z.object({
  kategori: z.enum(KATEGORI_KELUHAN, {
    message: "Kategori keluhan tidak valid.",
  }),
  isi: z
    .string({ message: "Isi keluhan wajib diisi." })
    .trim()
    .min(10, "Isi keluhan minimal 10 karakter.")
    .max(1000, "Isi keluhan maksimal 1000 karakter."),
});

export function validasiKeluhan(body) {
  const hasil = skemaKeluhan.safeParse(body);

  if (hasil.success) {
    return { ok: true, data: hasil.data };
  }

  // Ubah daftar issue Zod menjadi { namaField: "pesan error" }
  const errors = {};
  for (const issue of hasil.error.issues) {
    const field = issue.path[0] ?? "umum";
    if (!errors[field]) errors[field] = issue.message;
  }

  return { ok: false, errors };
}

// ===== Alur perubahan status (dipakai PATCH /api/keluhan/[id]) =====

// Peta: role -> status sekarang -> daftar status tujuan yang diizinkan
export const TRANSISI_STATUS = {
  ADMIN: { DIAJUKAN: ["TEREKAP", "DITOLAK"] },
  PENGELOLA: { TEREKAP: ["DIPROSES"], DIPROSES: ["SELESAI"] },
};

const skemaPerubahanStatus = z.object({
  status: z.enum(["TEREKAP", "DITOLAK", "DIPROSES", "SELESAI"], {
    message: "Status tujuan tidak valid.",
  }),
  catatan: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter.")
    .optional(),
});

export function validasiPerubahanStatus(body) {
  const hasil = skemaPerubahanStatus.safeParse(body);
  if (hasil.success) return { ok: true, data: hasil.data };

  const errors = {};
  for (const issue of hasil.error.issues) {
    const field = issue.path[0] ?? "umum";
    if (!errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}

// Label periode rekap mingguan berformat ISO, contoh: "2026-W51"
export function periodeRekapSekarang(tanggal = new Date()) {
  const d = new Date(
    Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()),
  );
  const hari = d.getUTCDay() || 7; // Minggu dihitung sebagai hari ke-7
  d.setUTCDate(d.getUTCDate() + 4 - hari); // geser ke hari Kamis minggu ini
  const awalTahun = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const minggu = Math.ceil(((d - awalTahun) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(minggu).padStart(2, "0")}`;
}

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

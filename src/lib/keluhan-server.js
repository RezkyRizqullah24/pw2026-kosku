/**
 * src/lib/keluhan-server.js
 * Pengecekan syarat pengajuan keluhan (Fitur 5):
 * sewa harus AKTIF dan tidak ada tagihan yang belum lunas.
 */

import { prisma } from "@/lib/prisma";

// Status tagihan yang dianggap "belum lunas" (cukup ubah di sini bila definisi tim berbeda)
const STATUS_TAGIHAN_BELUM_LUNAS = [
  "BELUM_BAYAR",
  "MENUNGGU_VERIFIKASI",
  "TERLAMBAT",
];

/**
 * Mengembalikan { ok: true, sewa } bila penyewa boleh mengajukan keluhan,
 * atau { ok: false, status, pesan } bila tidak.
 */
export async function cekSyaratKeluhan(userId) {
  const penyewa = await prisma.penyewa.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!penyewa) {
    return {
      ok: false,
      status: 403,
      pesan: "Profil penyewa belum ada. Ajukan sewa kamar terlebih dahulu.",
    };
  }

  const sewa = await prisma.sewa.findFirst({
    where: { penyewaId: penyewa.id, status: "AKTIF" },
    select: { id: true, kamar: { select: { nomor: true } } },
  });

  if (!sewa) {
    return {
      ok: false,
      status: 403,
      pesan: "Keluhan hanya bisa diajukan saat sewa kamar berstatus AKTIF.",
    };
  }

  const jumlahBelumLunas = await prisma.tagihan.count({
    where: {
      sewaId: sewa.id,
      status: { in: STATUS_TAGIHAN_BELUM_LUNAS },
    },
  });

  if (jumlahBelumLunas > 0) {
    return {
      ok: false,
      status: 403,
      pesan:
        "Lunasi seluruh tagihan terlebih dahulu sebelum mengajukan keluhan.",
    };
  }

  return { ok: true, sewa };
}

/**
 * src/lib/checkout-helper.js
 * Perhitungan dan validasi check-out & pengembalian deposit (Fitur 5).
 */

import { z } from "zod";

// Selaras dengan tagihan-helper.js: tagihan belum dibayar = tunggakan
export const STATUS_TUNGGAKAN = ["BELUM_BAYAR", "TERLAMBAT"];

// Tanggal hari ini (WIB) berformat YYYY-MM-DD; format ISO bisa dibandingkan sebagai teks
export function hariIniJakarta() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

/**
 * Menghitung pengembalian deposit.
 * tagihan: array { jumlah, status } milik sewa tersebut (semua status).
 */
export function hitungDeposit({ nominalDeposit, potonganKerusakan = 0, tagihan = [] }) {
  const potonganTunggakan = tagihan
    .filter((t) => STATUS_TUNGGAKAN.includes(t.status))
    .reduce((total, t) => total + t.jumlah, 0);

  // Bukti bayar yang belum dicek admin: finalisasi harus menunggu
  const adaMenungguVerifikasi = tagihan.some((t) => t.status === "MENUNGGU_VERIFIKASI");

  const totalPotongan = potonganKerusakan + potonganTunggakan;

  return {
    nominalDeposit,
    potonganKerusakan,
    potonganTunggakan,
    totalPotongan,
    depositKembali: Math.max(0, nominalDeposit - totalPotongan),
    // Bila potongan melebihi deposit, selisihnya masih menjadi kewajiban penyewa
    kekurangan: Math.max(0, totalPotongan - nominalDeposit),
    adaMenungguVerifikasi,
  };
}

const skemaPengajuan = z.object({
  tglKeluar: z
    .string({ message: "Tanggal keluar wajib diisi." })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD."),
});

export function validasiPengajuanCheckout(body, hariIni = hariIniJakarta()) {
  const hasil = skemaPengajuan.safeParse(body);
  if (!hasil.success) {
    return { ok: false, errors: { tglKeluar: hasil.error.issues[0].message } };
  }

  const teks = hasil.data.tglKeluar;
  const tanggal = new Date(`${teks}T00:00:00.000Z`);

  // Menolak tanggal yang tidak ada di kalender, misalnya 2027-02-31
  if (Number.isNaN(tanggal.getTime()) || tanggal.toISOString().slice(0, 10) !== teks) {
    return { ok: false, errors: { tglKeluar: "Tanggal tidak valid." } };
  }
  if (teks < hariIni) {
    return { ok: false, errors: { tglKeluar: "Tanggal keluar tidak boleh sebelum hari ini." } };
  }

  return { ok: true, data: { tglKeluar: tanggal } };
}

const skemaFinalisasi = z.object({
  potonganKerusakan: z.coerce
    .number({ message: "Potongan harus berupa angka." })
    .int("Potongan harus bilangan bulat.")
    .min(0, "Potongan tidak boleh negatif.")
    .max(100000000, "Potongan terlalu besar."),
});

export function validasiFinalisasiCheckout(body) {
  const hasil = skemaFinalisasi.safeParse(body);
  if (!hasil.success) {
    return {
      ok: false,
      errors: { potonganKerusakan: hasil.error.issues[0].message },
    };
  }

  return { ok: true, data: { potonganKerusakan: hasil.data.potonganKerusakan } };
}
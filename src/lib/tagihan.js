// src/lib/tagihan.js
// Fitur 4: logika tagihan bulanan, status TERLAMBAT, dan cek lunas.
import { prisma } from "./prisma";

const HARI_JATUH_TEMPO = 2; // aturan bisnis: jatuh tempo 2 hari, tanpa denda

// Tanggal hari ini (zona WIB) sebagai tanggal-saja (00:00 UTC), cocok dengan kolom @db.Date
export function hariIni() {
  const s = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  return new Date(`${s}T00:00:00.000Z`);
}

function tambahHari(tanggal, jumlah) {
  const d = new Date(tanggal);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d;
}

// Format periode: "YYYY-MM" (contoh: "2027-01")
function formatPeriode(tanggal) {
  const y = tanggal.getUTCFullYear();
  const m = String(tanggal.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/**
 * Terbitkan tagihan BULANAN untuk satu sewa (anti-duplikasi).
 * - Hanya untuk sewa AKTIF.
 * - Bulan ke-1 sudah ditagih lewat tagihan AWAL, jadi mulai dari bulan ke-2.
 * - Tidak melebihi durasi_bulan.
 * - bulanKe (opsional): paksa bulan tertentu, default = bulan berjalan sejak tgl_masuk.
 */
export async function terbitkanTagihanBulanan(sewaId, { bulanKe } = {}) {
  const sewa = await prisma.sewa.findUnique({
    where: { id: sewaId },
    include: { kamar: true },
  });

  if (!sewa) return { dibuat: false, alasan: "Sewa tidak ditemukan" };
  if (sewa.status !== "AKTIF")
    return { dibuat: false, alasan: "Sewa tidak aktif" };

  const sekarang = hariIni();
  const masuk = sewa.tglMasuk;

  const selisihBulan =
    (sekarang.getUTCFullYear() - masuk.getUTCFullYear()) * 12 +
    (sekarang.getUTCMonth() - masuk.getUTCMonth());
  const nomorBulan = bulanKe ?? selisihBulan + 1;

  if (nomorBulan < 2)
    return {
      dibuat: false,
      alasan: "Bulan ke-1 sudah ditagih lewat tagihan AWAL",
    };
  if (nomorBulan > sewa.durasiBulan)
    return { dibuat: false, alasan: "Melebihi durasi sewa" };

  const tanggalPeriode = new Date(
    Date.UTC(masuk.getUTCFullYear(), masuk.getUTCMonth() + (nomorBulan - 1), 1),
  );
  const periode = formatPeriode(tanggalPeriode);

  // Anti-duplikasi (unique sewa_id + periode)
  const sudahAda = await prisma.tagihan.findUnique({
    where: { sewaId_periode: { sewaId, periode } },
  });
  if (sudahAda)
    return {
      dibuat: false,
      alasan: "Tagihan periode ini sudah ada",
      tagihan: sudahAda,
    };

  try {
    const tagihan = await prisma.tagihan.create({
      data: {
        sewaId,
        jenisTagihan: "BULANAN",
        periode,
        jumlah: sewa.kamar.hargaPerBulan,
        jatuhTempo: tambahHari(sekarang, HARI_JATUH_TEMPO),
        status: "BELUM_BAYAR",
      },
    });
    return { dibuat: true, tagihan };
  } catch (err) {
    // P2002 = unique constraint (kalau dua proses menerbitkan bersamaan)
    if (err.code === "P2002")
      return { dibuat: false, alasan: "Tagihan periode ini sudah ada" };
    throw err;
  }
}

/** Terbitkan tagihan bulanan untuk semua sewa AKTIF. */
export async function terbitkanSemuaTagihanBulanan() {
  const sewaAktif = await prisma.sewa.findMany({
    where: { status: "AKTIF" },
    select: { id: true },
  });

  const hasil = [];
  for (const s of sewaAktif) {
    hasil.push({ sewaId: s.id, ...(await terbitkanTagihanBulanan(s.id)) });
  }
  return hasil;
}

/**
 * Ubah BELUM_BAYAR -> TERLAMBAT jika jatuh tempo sudah lewat. Tanpa denda.
 * Penyewa tetap bisa upload bukti walau TERLAMBAT.
 */
export async function updateTagihanTerlambat() {
  const hasil = await prisma.tagihan.updateMany({
    where: { status: "BELUM_BAYAR", jatuhTempo: { lt: hariIni() } },
    data: { status: "TERLAMBAT" },
  });
  return hasil.count;
}

/** Panggil di awal halaman tagihan (admin/penyewa) agar status selalu terbaru. */
export async function sinkronTagihan() {
  await terbitkanSemuaTagihanBulanan();
  const terlambat = await updateTagihanTerlambat();
  return { terlambat };
}

/**
 * Untuk Fitur 5 (keluhan): true jika semua tagihan yang sudah terbit untuk sewa ini LUNAS.
 */
export async function cekTagihanLunas(sewaId) {
  const belumLunas = await prisma.tagihan.count({
    where: { sewaId, status: { not: "LUNAS" } },
  });
  return belumLunas === 0;
}

// src/lib/dashboard-admin.js
import { prisma } from "./prisma";
import { sinkronTagihan } from "./tagihan";

export async function getRingkasanAdmin() {
  await sinkronTagihan(); // pastikan status TERLAMBAT terbaru

  const [kamarGrup, totalPenyewa, tunggakan, keluhanAktif, menungguVerifikasi] =
    await Promise.all([
      prisma.kamar.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.penyewa.count(),
      prisma.tagihan.aggregate({
        where: { status: { in: ["BELUM_BAYAR", "TERLAMBAT"] } },
        _sum: { jumlah: true },
        _count: { _all: true },
      }),
      prisma.keluhan.count({
        where: { status: { in: ["DIAJUKAN", "TEREKAP", "DIPROSES"] } },
      }),
      prisma.pembayaran.count({ where: { statusVerifikasi: "MENUNGGU" } }),
    ]);

  const kamar = { KOSONG: 0, DIPESAN: 0, TERISI: 0 };
  for (const k of kamarGrup) kamar[k.status] = k._count._all;

  return {
    kamar,
    totalKamar: kamar.KOSONG + kamar.DIPESAN + kamar.TERISI,
    totalPenyewa,
    tunggakanJumlah: tunggakan._sum.jumlah || 0,
    tunggakanTagihan: tunggakan._count._all,
    keluhanAktif,
    menungguVerifikasi,
  };
}

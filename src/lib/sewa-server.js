/**
 * src/lib/sewa-server.js
 * Helper khusus sisi server untuk Fitur 3 (mengimpor Prisma dan Better Auth).
 * JANGAN impor file ini di dalam komponen bertanda "use client".
 */

import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

/**
 * Membuat objek Error dengan properti httpStatus agar mudah ditangkap
 * di luar prisma.$transaction dan dikembalikan sebagai respons HTTP (403/404/409).
 */
export function buatHttpError(message, httpStatus) {
  const err = new Error(message);
  err.httpStatus = httpStatus;
  return err;
}

/**
 * Membaca sesi login aktif dari Better Auth (Next.js 16 mewajibkan await headers())
 * sekaligus menormalisasi role user menjadi huruf besar ("ADMIN", "PENGELOLA", "PENYEWA").
 * Mengembalikan null jika user belum login.
 */
export async function getSessionDanRole() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return null;
  }

  return {
    session,
    role: String(session.user.role || "PENYEWA").toUpperCase(),
  };
}

/**
 * Menjalankan auto-batal booking kedaluwarsa di sisi server (Aturan Bisnis #3 + kesepakatan Fitur 4):
 * - Booking berstatus DISETUJUI yang sudah melewati bookingExpiredAt AKAN dibatalkan otomatis
 *   dan status kamarnya kembali KOSONG,
 * - KECUALI tagihan AWAL-nya sudah berstatus LUNAS atau MENUNGGU_VERIFIKASI
 *   (bukti transfer sudah diunggah penyewa, sehingga booking ditahan menunggu verifikasi Admin).
 *
 * Catatan: jika nanti Admin menolak bukti transfer (status tagihan kembali BELUM_BAYAR) saat timer
 * sudah lewat, pemanggilan fungsi ini berikutnya akan otomatis membatalkan booking tersebut.
 */
export async function batalkanBookingKadaluarsa() {
  const sekarang = new Date();

  await prisma.$transaction(async (tx) => {
    const daftarKadaluarsa = await tx.sewa.findMany({
      where: {
        status: "DISETUJUI",
        bookingExpiredAt: { lt: sekarang },
        tagihan: {
          none: {
            jenisTagihan: "AWAL",
            // Keputusan koordinasi Fitur 4: tahan booking saat sudah lunas atau sedang menunggu verifikasi
            status: { in: ["LUNAS", "MENUNGGU_VERIFIKASI"] },
          },
        },
      },
      select: { id: true, kamarId: true },
    });

    if (daftarKadaluarsa.length === 0) return;

    const daftarSewaId = daftarKadaluarsa.map((item) => item.id);
    const daftarKamarId = [...new Set(daftarKadaluarsa.map((item) => item.kamarId))];

    // Guard status: "DISETUJUI" mencegah tabrakan jika Admin baru saja memproses sewa ini
    await tx.sewa.updateMany({
      where: {
        id: { in: daftarSewaId },
        status: "DISETUJUI",
      },
      data: { status: "BATAL" },
    });

    // Kembalikan kamar ke KOSONG hanya jika tidak ada sewa DISETUJUI/AKTIF lain di kamar tersebut
    for (const kamarId of daftarKamarId) {
      const masihTerpakai = await tx.sewa.findFirst({
        where: {
          kamarId,
          status: { in: ["DISETUJUI", "AKTIF"] },
        },
        select: { id: true },
      });

      if (!masihTerpakai) {
        await tx.kamar.updateMany({
          where: { id: kamarId, status: "DIPESAN" },
          data: { status: "KOSONG" },
        });
      }
    }
  });
}
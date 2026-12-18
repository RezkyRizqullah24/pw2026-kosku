/**
 * src/app/api/sewa/route.js
 * Endpoint utama Fitur 3 (REST API resource Sewa):
 * - GET  /api/sewa : Mengambil daftar sewa (ADMIN lihat semua, PENYEWA lihat miliknya, PENGELOLA ditolak 403).
 *                    Mendukung query ?status=MENGAJUKAN dan ?cari=kata_kunci.
 * - POST /api/sewa : Membuat pengajuan sewa kamar baru khusus PENYEWA (status awal: MENGAJUKAN).
 */

import { NextResponse } from "next/server";
import { headers } from "next/headers";

// TODO: sesuaikan tanda { } jika export di prisma.js / auth.js menggunakan export default
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

import { LABEL_STATUS_SEWA, validasiPengajuanSewa } from "@/lib/sewa-helper";

// Helper untuk melempar error dengan status HTTP spesifik dari dalam transaksi Prisma
function buatHttpError(message, httpStatus) {
  const err = new Error(message);
  err.httpStatus = httpStatus;
  return err;
}

/**
 * Menjalankan logika auto-batal booking di sisi server (Aturan Bisnis #3 Planning v3.0):
 * Setiap pengajuan berstatus DISETUJUI yang sudah melewati bookingExpiredAt dan
 * tagihan AWAL-nya belum LUNAS akan diubah menjadi BATAL dan kamarnya kembali KOSONG.
 *
 * Catatan koordinasi dengan Fitur 4: jika nanti tim sepakat bukti yang berstatus
 * MENUNGGU_VERIFIKASI tidak boleh auto-batal, cukup tambahkan "MENUNGGU_VERIFIKASI"
 * ke dalam array `status: { in: ["LUNAS", "MENUNGGU_VERIFIKASI"] }` di bawah.
 */
async function batalkanBookingKadaluarsa() {
  const sekarang = new Date();

  await prisma.$transaction(async (tx) => {
    const daftarKadaluarsa = await tx.sewa.findMany({
      where: {
        status: "DISETUJUI",
        bookingExpiredAt: { lt: sekarang },
        tagihan: {
          none: {
            jenisTagihan: "AWAL",
            status: "LUNAS",
          },
        },
      },
      select: { id: true, kamarId: true },
    });

    if (daftarKadaluarsa.length === 0) return;

    const daftarSewaId = daftarKadaluarsa.map((item) => item.id);
    const daftarKamarId = [...new Set(daftarKadaluarsa.map((item) => item.kamarId))];

    // Ubah status sewa kadaluarsa menjadi BATAL (tambahkan guard status agar aman dari race condition)
    await tx.sewa.updateMany({
      where: {
        id: { in: daftarSewaId },
        status: "DISETUJUI",
      },
      data: { status: "BATAL" },
    });

    // Kembalikan status kamar ke KOSONG hanya jika tidak ada sewa aktif/disetujui lain di kamar itu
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

/**
 * GET /api/sewa
 * Query param opsional:
 * - ?status=MENGAJUKAN|DISETUJUI|DITOLAK|AKTIF|SELESAI|BATAL
 * - ?cari=teks (cari berdasarkan noKontrak, nomor kamar, nama/no HP penyewa)
 */
export async function GET(request) {
  try {
    // 1. Cek sesi login Better Auth di server (Next.js 16 mewajibkan await headers())
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const role = String(session.user.role || "PENYEWA").toUpperCase();

    // Sesuai Planning v3.0: PENGELOLA hanya bertugas menangani keluhan terekap
    if (role === "PENGELOLA") {
      return NextResponse.json(
        { error: "Akses ditolak. Role PENGELOLA hanya dapat mengakses data keluhan." },
        { status: 403 }
      );
    }

    // 2. Jalankan auto-batal booking kadaluarsa sebelum membaca data sewa terbaru
    await batalkanBookingKadaluarsa();

    // 3. Validasi filter query ?status= dan baca ?cari=
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const cari = (searchParams.get("cari") || "").trim();
    const daftarStatusValid = Object.keys(LABEL_STATUS_SEWA);

    if (statusParam && !daftarStatusValid.includes(statusParam)) {
      return NextResponse.json(
        { error: `Status '${statusParam}' tidak valid.` },
        { status: 400 }
      );
    }

    const filterStatus = statusParam ? { status: statusParam } : {};

    // 4. Role ADMIN dapat melihat seluruh pengajuan & data sewa kos
    if (role === "ADMIN") {
      const daftarSewa = await prisma.sewa.findMany({
        where: {
          ...filterStatus,
          ...(cari
            ? {
                OR: [
                  { noKontrak: { contains: cari, mode: "insensitive" } },
                  { penyewa: { nama: { contains: cari, mode: "insensitive" } } },
                  { penyewa: { noHp: { contains: cari, mode: "insensitive" } } },
                  { kamar: { nomor: { contains: cari, mode: "insensitive" } } },
                ],
              }
            : {}),
        },
        include: {
          penyewa: true,
          kamar: { include: { fasilitas: true } },
          tagihan: {
            select: {
              id: true,
              jenisTagihan: true,
              periode: true,
              jumlah: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ data: daftarSewa });
    }

    // 5. Role PENYEWA hanya boleh melihat riwayat sewa miliknya sendiri
    const penyewa = await prisma.penyewa.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!penyewa) {
      return NextResponse.json({ data: [] });
    }

    const riwayatSewa = await prisma.sewa.findMany({
      where: {
        penyewaId: penyewa.id,
        ...filterStatus,
        ...(cari
          ? {
              OR: [
                { noKontrak: { contains: cari, mode: "insensitive" } },
                { kamar: { nomor: { contains: cari, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        kamar: { include: { fasilitas: true } },
        tagihan: {
          select: {
            id: true,
            jenisTagihan: true,
            periode: true,
            jumlah: true,
            jatuhTempo: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: riwayatSewa });
  } catch (error) {
    console.error("[GET /api/sewa]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengambil data sewa." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/sewa
 * Membuat pengajuan sewa kamar baru (khusus role PENYEWA).
 * Status awal otomatis MENGAJUKAN, sedangkan status kamar tetap KOSONG sampai disetujui ADMIN.
 */
export async function POST(request) {
  try {
    // 1. Cek sesi login & pastikan hanya PENYEWA yang boleh mengajukan sewa
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk mengajukan sewa." },
        { status: 401 }
      );
    }

    const role = String(session.user.role || "PENYEWA").toUpperCase();
    if (role !== "PENYEWA") {
      return NextResponse.json(
        { error: "Hanya akun PENYEWA yang dapat mengajukan sewa kamar." },
        { status: 403 }
      );
    }

    // 2. Pastikan kamar dari booking yang sudah lewat batas timer langsung kembali KOSONG
    await batalkanBookingKadaluarsa();

    // 3. Parsing JSON body secara aman (mengembalikan 400 jika JSON rusak)
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    // 4. Cek apakah user sudah punya profil di tabel penyewa
    const penyewaLama = await prisma.penyewa.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    // Validasi dengan Zod (profilPenyewa wajib dikirim hanya jika belum punya profil)
    const hasilValidasi = validasiPengajuanSewa(body, !penyewaLama);
    if (!hasilValidasi.ok) {
      return NextResponse.json(
        {
          error: "Data pengajuan sewa belum lengkap atau tidak valid.",
          errors: hasilValidasi.errors,
        },
        { status: 400 }
      );
    }

    const { kamarId, tglMasuk, durasiBulan, profilPenyewa } = hasilValidasi.data;

    // 5. Simpan secara atomik dalam transaksi (gagal satu -> batal semua)
    const sewaBaru = await prisma.$transaction(async (tx) => {
      const kamar = await tx.kamar.findUnique({
        where: { id: kamarId },
        select: { id: true, nomor: true, status: true },
      });

      if (!kamar) {
        throw buatHttpError("Kamar tidak ditemukan.", 404);
      }

      if (kamar.status !== "KOSONG") {
        throw buatHttpError(
          `Kamar ${kamar.nomor} sedang tidak tersedia (status: ${kamar.status}).`,
          409
        );
      }

      // Gunakan profil yang ada, atau buat baru tanpa NIK/KTP (pakai tanggalLahir)
      let penyewaId = penyewaLama?.id;
      if (!penyewaId) {
        const penyewaBaru = await tx.penyewa.create({
          data: {
            userId: session.user.id,
            nama: profilPenyewa.nama,
            tanggalLahir: profilPenyewa.tanggalLahir,
            noHp: profilPenyewa.noHp,
            email: profilPenyewa.email,
            alamatAsal: profilPenyewa.alamatAsal,
            kontakDarurat: profilPenyewa.kontakDarurat,
            pekerjaan: profilPenyewa.pekerjaan,
          },
          select: { id: true },
        });
        penyewaId = penyewaBaru.id;
      }

      // Cegah pengajuan ganda untuk kamar yang sama selama masih berjalan
      const sewaGanda = await tx.sewa.findFirst({
        where: {
          penyewaId,
          kamarId,
          status: { in: ["MENGAJUKAN", "DISETUJUI", "AKTIF"] },
        },
        select: { id: true },
      });

      if (sewaGanda) {
        throw buatHttpError(
          "Kamu sudah memiliki pengajuan atau sewa aktif untuk kamar ini.",
          409
        );
      }

      return tx.sewa.create({
        data: {
          penyewaId,
          kamarId,
          tglMasuk,
          durasiBulan,
          status: "MENGAJUKAN",
        },
        include: {
          kamar: true,
          penyewa: true,
        },
      });
    });

    return NextResponse.json(
      {
        message: "Pengajuan sewa berhasil dikirim. Menunggu konfirmasi admin.",
        data: sewaBaru,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error?.httpStatus) {
      return NextResponse.json(
        { error: error.message },
        { status: error.httpStatus }
      );
    }

    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Data sudah tercatat. Silakan muat ulang halaman dan coba lagi." },
        { status: 409 }
      );
    }

    console.error("[POST /api/sewa]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pengajuan sewa." },
      { status: 500 }
    );
  }
}
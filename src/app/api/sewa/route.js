/**
 * src/app/api/sewa/route.js
 * Endpoint daftar & pengajuan sewa (Fitur 3):
 * - GET  /api/sewa : Daftar sewa (ADMIN lihat semua, PENYEWA lihat miliknya, PENGELOLA ditolak 403).
 *                    Mendukung filter ?status=MENGAJUKAN dan pencarian ?cari=kata_kunci.
 * - POST /api/sewa : Pengajuan sewa baru khusus PENYEWA (status awal: MENGAJUKAN).
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LABEL_STATUS_SEWA, validasiPengajuanSewa } from "@/lib/sewa-helper";
import {
  batalkanBookingKadaluarsa,
  buatHttpError,
  getSessionDanRole,
} from "@/lib/sewa-server";

export async function GET(request) {
  try {
    // 1. Verifikasi sesi login dan role dari Better Auth
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { session, role } = authInfo;

    // Role PENGELOLA hanya mengurus keluhan terekap, bukan transaksi sewa
    if (role === "PENGELOLA") {
      return NextResponse.json(
        { error: "Akses ditolak. Role PENGELOLA hanya dapat mengakses data keluhan." },
        { status: 403 }
      );
    }

    // 2. Jalankan auto-batal untuk booking kedaluwarsa (tetap menahan MENUNGGU_VERIFIKASI & LUNAS)
    await batalkanBookingKadaluarsa();

    // 3. Validasi filter query ?status= dan baca kata kunci ?cari=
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

    // 4. Role ADMIN melihat semua data sewa lengkap dengan info penyewa, kamar, dan ringkasan tagihan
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

export async function POST(request) {
  try {
    // 1. Wajib login sebagai PENYEWA
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk mengajukan sewa." },
        { status: 401 }
      );
    }

    const { session, role } = authInfo;
    if (role !== "PENYEWA") {
      return NextResponse.json(
        { error: "Hanya akun PENYEWA yang dapat mengajukan sewa kamar." },
        { status: 403 }
      );
    }

    // 2. Pastikan kamar dari booking yang sudah lewat batas timer kembali KOSONG
    await batalkanBookingKadaluarsa();

    // 3. Parsing JSON body secara aman (kembalikan 400 jika JSON rusak)
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    // 4. Cek apakah akun ini sudah memiliki profil Penyewa (1 user = maksimal 1 profil penyewa)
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

    // 5. Transaksi atomik: buat profil penyewa (bila belum ada) dan simpan pengajuan sewa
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

      // Gunakan profil yang ada, atau buat baru tanpa NIK/KTP (memakai tanggalLahir)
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
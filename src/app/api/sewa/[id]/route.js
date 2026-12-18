/**
 * src/app/api/sewa/[id]/route.js
 * Endpoint detail & aksi lifecycle Fitur 3:
 * - GET    /api/sewa/[id] : Detail satu data sewa beserta tagihan & riwayat pembayaran.
 * - PATCH  /api/sewa/[id] : Transisi status sesuai field `aksi`:
 *                           SETUJUI, TOLAK, TERBITKAN_KONTRAK, SERAH_TERIMA (khusus ADMIN),
 *                           dan BATAL (ADMIN atau PENYEWA pemilik).
 * - DELETE /api/sewa/[id] : Hapus pengajuan yang belum aktif/lunas (untuk kelengkapan REST API).
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buatNoKontrak,
  hitungBookingExpiredAt,
  parseTanggalDateOnly,
  tanggalJakarta,
  validasiAksiPatchSewa,
} from "@/lib/sewa-helper";
import {
  batalkanBookingKadaluarsa,
  buatHttpError,
  getSessionDanRole,
} from "@/lib/sewa-server";

// Daftar aksi PATCH yang hanya boleh dijalankan oleh role ADMIN
const AKSI_KHUSUS_ADMIN = ["SETUJUI", "TOLAK", "TERBITKAN_KONTRAK", "SERAH_TERIMA"];

/**
 * Mengambil parameter dinamis [id] (Next.js 16 mewajibkan await params)
 * dan memastikannya berupa bilangan bulat positif tanpa karakter lain (mis. menolak "12abc").
 */
async function parseSewaId(params) {
  const { id } = await params;
  const teksId = String(id ?? "");
  if (!/^\d+$/.test(teksId)) return null;

  const nilai = Number(teksId);
  return Number.isSafeInteger(nilai) && nilai > 0 ? nilai : null;
}

// Relasi standar yang dikembalikan setelah data sewa dibaca atau diperbarui
const INCLUDE_DETAIL_SEWA = {
  penyewa: true,
  kamar: { include: { fasilitas: true } },
  tagihan: {
    include: {
      pembayaran: { orderBy: { tglBayar: "desc" } },
    },
    orderBy: { createdAt: "asc" },
  },
};

export async function GET(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { session, role } = authInfo;
    if (role === "PENGELOLA") {
      return NextResponse.json(
        { error: "Akses ditolak. Role PENGELOLA hanya dapat mengakses data keluhan." },
        { status: 403 }
      );
    }

    const sewaId = await parseSewaId(params);
    if (!sewaId) {
      return NextResponse.json(
        { error: "ID sewa tidak valid." },
        { status: 400 }
      );
    }

    // Cek auto-batal dulu supaya status yang ditampilkan di halaman detail selalu akurat
    await batalkanBookingKadaluarsa();

    const sewa = await prisma.sewa.findUnique({
      where: { id: sewaId },
      include: INCLUDE_DETAIL_SEWA,
    });

    if (!sewa) {
      return NextResponse.json(
        { error: "Data sewa tidak ditemukan." },
        { status: 404 }
      );
    }

    // Proteksi horizontal: penyewa hanya boleh membuka data sewanya sendiri
    if (role === "PENYEWA" && sewa.penyewa.userId !== session.user.id) {
      return NextResponse.json(
        { error: "Kamu tidak memiliki akses ke data sewa ini." },
        { status: 403 }
      );
    }

    return NextResponse.json({ data: sewa });
  } catch (error) {
    console.error("[GET /api/sewa/[id]]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengambil detail sewa." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { session, role } = authInfo;
    if (role === "PENGELOLA") {
      return NextResponse.json(
        { error: "Akses ditolak. Role PENGELOLA tidak dapat mengubah data sewa." },
        { status: 403 }
      );
    }

    const sewaId = await parseSewaId(params);
    if (!sewaId) {
      return NextResponse.json(
        { error: "ID sewa tidak valid." },
        { status: 400 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    // Validasi payload & jenis aksi menggunakan Zod
    const hasilValidasi = validasiAksiPatchSewa(body);
    if (!hasilValidasi.ok) {
      return NextResponse.json(
        {
          error: "Data perubahan sewa tidak valid.",
          errors: hasilValidasi.errors,
        },
        { status: 400 }
      );
    }

    const data = hasilValidasi.data;

    // Cek hak akses per aksi sebelum menyentuh database
    if (AKSI_KHUSUS_ADMIN.includes(data.aksi) && role !== "ADMIN") {
      return NextResponse.json(
        { error: "Aksi ini hanya dapat dilakukan oleh ADMIN." },
        { status: 403 }
      );
    }

    // Jalankan auto-batal terlebih dulu agar Admin tidak memproses booking yang sudah kedaluwarsa
    await batalkanBookingKadaluarsa();

    // Seluruh transisi status dijalankan dalam 1 transaksi database agar anti double-booking
    const hasil = await prisma.$transaction(async (tx) => {
      const sewa = await tx.sewa.findUnique({
        where: { id: sewaId },
        include: {
          penyewa: { select: { userId: true } },
          kamar: true,
          tagihan: {
            select: { id: true, jenisTagihan: true, status: true },
          },
        },
      });

      if (!sewa) {
        throw buatHttpError("Data sewa tidak ditemukan.", 404);
      }

      // --- AKSI 1: ADMIN MENYETUJUI PENGAJUAN (MENGAJUKAN -> DISETUJUI, Kamar -> DIPESAN) ---
      if (data.aksi === "SETUJUI") {
        if (sewa.status !== "MENGAJUKAN") {
          throw buatHttpError(
            `Hanya pengajuan berstatus MENGAJUKAN yang dapat disetujui (status saat ini: ${sewa.status}).`,
            409
          );
        }

        // Kunci kamar secara atomik: hanya berhasil bila kamar masih benar-benar KOSONG
        const kunciKamar = await tx.kamar.updateMany({
          where: { id: sewa.kamarId, status: "KOSONG" },
          data: { status: "DIPESAN" },
        });

        if (kunciKamar.count === 0) {
          throw buatHttpError(
            `Kamar ${sewa.kamar.nomor} sedang tidak tersedia atau sudah dipesan pengajuan lain.`,
            409
          );
        }

        const updateSewa = await tx.sewa.updateMany({
          where: { id: sewa.id, status: "MENGAJUKAN" },
          data: {
            status: "DISETUJUI",
            bookingExpiredAt: hitungBookingExpiredAt(data.durasiJamBooking),
            alasanTolak: null,
          },
        });

        // Bila status sewa sempat berubah di detik yang sama, lempar error agar kamar ikut di-rollback
        if (updateSewa.count === 0) {
          throw buatHttpError("Status pengajuan baru saja berubah. Muat ulang halaman.", 409);
        }

        return {
          pesan: `Pengajuan disetujui. Kamar ${sewa.kamar.nomor} ditahan selama ${data.durasiJamBooking} jam.`,
          sewa: await tx.sewa.findUnique({ where: { id: sewa.id }, include: INCLUDE_DETAIL_SEWA }),
        };
      }

      // --- AKSI 2: ADMIN MENOLAK PENGAJUAN (MENGAJUKAN -> DITOLAK) ---
      if (data.aksi === "TOLAK") {
        const updateSewa = await tx.sewa.updateMany({
          where: { id: sewa.id, status: "MENGAJUKAN" },
          data: {
            status: "DITOLAK",
            alasanTolak: data.alasanTolak,
          },
        });

        if (updateSewa.count === 0) {
          throw buatHttpError(
            `Hanya pengajuan berstatus MENGAJUKAN yang dapat ditolak (status saat ini: ${sewa.status}).`,
            409
          );
        }

        return {
          pesan: "Pengajuan sewa berhasil ditolak.",
          sewa: await tx.sewa.findUnique({ where: { id: sewa.id }, include: INCLUDE_DETAIL_SEWA }),
        };
      }

      // --- AKSI 3: ADMIN TERBITKAN KONTRAK & TAGIHAN AWAL (deposit + sewa bulan 1) ---
      if (data.aksi === "TERBITKAN_KONTRAK") {
        if (sewa.status !== "DISETUJUI") {
          throw buatHttpError(
            `Kontrak hanya dapat diterbitkan untuk sewa berstatus DISETUJUI (status saat ini: ${sewa.status}).`,
            409
          );
        }

        const tagihanAwal = sewa.tagihan.find((t) => t.jenisTagihan === "AWAL");
        if (tagihanAwal && tagihanAwal.status === "LUNAS") {
          throw buatHttpError(
            "Tagihan awal sudah berstatus LUNAS. Kontrak tidak dapat diubah di tahap ini.",
            409
          );
        }

        const tglKontrak = data.tglKontrak
          ? parseTanggalDateOnly(data.tglKontrak)
          : parseTanggalDateOnly(tanggalJakarta(new Date()));

        // Pakai input manual Admin jika ada; jika kosong, pertahankan yang lama atau buat otomatis (KTR-YYYY-XXX)
        const noKontrak = data.noKontrak || sewa.noKontrak || buatNoKontrak(sewa.id, tglKontrak);

        await tx.sewa.update({
          where: { id: sewa.id },
          data: { noKontrak, tglKontrak },
        });

        // Buat tagihan AWAL hanya jika belum pernah dibuat (aman bila Admin mengedit ulang nomor kontrak)
        let tagihanBaruDibuat = false;
        if (!tagihanAwal) {
          // Aturan Bisnis #1: tagihan awal = harga sewa bulan ke-1 + nominal deposit kamar
          const jumlahTagihanAwal = sewa.kamar.hargaPerBulan + sewa.kamar.nominalDeposit;

          // Format periode "YYYY-MM" dari tglMasuk (cocokkan dengan format di prisma/seed.mjs & Fitur 4)
          const periode = sewa.tglMasuk.toISOString().slice(0, 7);

          const jatuhTempo = parseTanggalDateOnly(
            tanggalJakarta(sewa.bookingExpiredAt || new Date())
          );

          await tx.tagihan.create({
            data: {
              sewaId: sewa.id,
              jenisTagihan: "AWAL",
              periode,
              jumlah: jumlahTagihanAwal,
              jatuhTempo,
              status: "BELUM_BAYAR",
            },
          });
          tagihanBaruDibuat = true;
        }

        return {
          pesan: tagihanBaruDibuat
            ? `Kontrak ${noKontrak} dan tagihan awal berhasil diterbitkan.`
            : `Data kontrak ${noKontrak} berhasil diperbarui.`,
          sewa: await tx.sewa.findUnique({ where: { id: sewa.id }, include: INCLUDE_DETAIL_SEWA }),
        };
      }

      // --- AKSI 4: ADMIN SERAH TERIMA KUNCI (DISETUJUI -> AKTIF, Kamar -> TERISI) ---
      if (data.aksi === "SERAH_TERIMA") {
        if (sewa.status !== "DISETUJUI") {
          throw buatHttpError(
            `Serah terima kunci hanya dapat dilakukan pada sewa berstatus DISETUJUI (status saat ini: ${sewa.status}).`,
            409
          );
        }

        if (!sewa.noKontrak) {
          throw buatHttpError(
            "Terbitkan kontrak dan tagihan awal terlebih dahulu sebelum serah terima kunci.",
            409
          );
        }

        const tagihanAwal = sewa.tagihan.find((t) => t.jenisTagihan === "AWAL");
        if (!tagihanAwal || tagihanAwal.status !== "LUNAS") {
          throw buatHttpError(
            "Tagihan awal belum berstatus LUNAS. Verifikasi pembayaran terlebih dahulu.",
            409
          );
        }

        const updateSewa = await tx.sewa.updateMany({
          where: { id: sewa.id, status: "DISETUJUI" },
          data: {
            jumlahKunci: data.jumlahKunci,
            beritaAcara: data.beritaAcara,
            status: "AKTIF",
          },
        });

        if (updateSewa.count === 0) {
          throw buatHttpError("Status sewa baru saja berubah. Muat ulang halaman.", 409);
        }

        await tx.kamar.update({
          where: { id: sewa.kamarId },
          data: { status: "TERISI" },
        });

        return {
          pesan: `Serah terima selesai. Sewa kini AKTIF dan kamar ${sewa.kamar.nomor} berstatus TERISI.`,
          sewa: await tx.sewa.findUnique({ where: { id: sewa.id }, include: INCLUDE_DETAIL_SEWA }),
        };
      }

      // --- AKSI 5: BATALKAN PENGAJUAN / BOOKING (MENGAJUKAN/DISETUJUI -> BATAL) ---
      if (role === "PENYEWA" && sewa.penyewa.userId !== session.user.id) {
        throw buatHttpError("Kamu tidak memiliki akses untuk membatalkan pengajuan ini.", 403);
      }

      if (!["MENGAJUKAN", "DISETUJUI"].includes(sewa.status)) {
        throw buatHttpError(
          `Hanya sewa berstatus MENGAJUKAN atau DISETUJUI yang dapat dibatalkan (status saat ini: ${sewa.status}).`,
          409
        );
      }

      const tagihanAwal = sewa.tagihan.find((t) => t.jenisTagihan === "AWAL");
      if (tagihanAwal?.status === "LUNAS") {
        throw buatHttpError(
          "Sewa dengan tagihan awal LUNAS tidak dapat dibatalkan langsung.",
          409
        );
      }

      // Jika penyewa sudah mengunggah bukti bayar, tidak boleh batal sendiri agar tidak bentrok dengan Admin
      if (role === "PENYEWA" && tagihanAwal?.status === "MENUNGGU_VERIFIKASI") {
        throw buatHttpError(
          "Bukti pembayaran sedang diverifikasi admin sehingga booking belum dapat dibatalkan sendiri.",
          409
        );
      }

      const statusSebelumnya = sewa.status;
      const updateSewa = await tx.sewa.updateMany({
        where: { id: sewa.id, status: statusSebelumnya },
        data: {
          status: "BATAL",
          ...(data.alasanTolak ? { alasanTolak: data.alasanTolak } : {}),
        },
      });

      if (updateSewa.count === 0) {
        throw buatHttpError("Status sewa baru saja berubah. Muat ulang halaman.", 409);
      }

      // Bila sebelumnya kamar sedang ditahan (DISETUJUI -> DIPESAN), kembalikan ke KOSONG bila tidak dipakai sewa lain
      if (statusSebelumnya === "DISETUJUI") {
        const masihTerpakai = await tx.sewa.findFirst({
          where: {
            kamarId: sewa.kamarId,
            status: { in: ["DISETUJUI", "AKTIF"] },
          },
          select: { id: true },
        });

        if (!masihTerpakai) {
          await tx.kamar.updateMany({
            where: { id: sewa.kamarId, status: "DIPESAN" },
            data: { status: "KOSONG" },
          });
        }
      }

      return {
        pesan: "Booking sewa berhasil dibatalkan.",
        sewa: await tx.sewa.findUnique({ where: { id: sewa.id }, include: INCLUDE_DETAIL_SEWA }),
      };
    });

    return NextResponse.json({
      message: hasil.pesan,
      data: hasil.sewa,
    });
  } catch (error) {
    if (error?.httpStatus) {
      return NextResponse.json(
        { error: error.message },
        { status: error.httpStatus }
      );
    }

    // Error P2002 biasanya terjadi bila Admin memasukkan noKontrak yang sudah dipakai sewa lain
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Nomor kontrak atau periode tagihan tersebut sudah digunakan." },
        { status: 409 }
      );
    }

    console.error("[PATCH /api/sewa/[id]]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui data sewa." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { session, role } = authInfo;
    if (role === "PENGELOLA") {
      return NextResponse.json(
        { error: "Akses ditolak. Role PENGELOLA tidak dapat menghapus data sewa." },
        { status: 403 }
      );
    }

    const sewaId = await parseSewaId(params);
    if (!sewaId) {
      return NextResponse.json(
        { error: "ID sewa tidak valid." },
        { status: 400 }
      );
    }

    await batalkanBookingKadaluarsa();

    const sewa = await prisma.sewa.findUnique({
      where: { id: sewaId },
      include: {
        penyewa: { select: { userId: true } },
        tagihan: { select: { status: true } },
      },
    });

    if (!sewa) {
      return NextResponse.json(
        { error: "Data sewa tidak ditemukan." },
        { status: 404 }
      );
    }

    if (role === "PENYEWA") {
      if (sewa.penyewa.userId !== session.user.id) {
        return NextResponse.json(
          { error: "Kamu tidak memiliki akses untuk menghapus pengajuan ini." },
          { status: 403 }
        );
      }

      if (sewa.status !== "MENGAJUKAN") {
        return NextResponse.json(
          { error: "Penyewa hanya dapat menghapus pengajuan yang masih berstatus MENGAJUKAN." },
          { status: 409 }
        );
      }
    } else {
      // ADMIN hanya boleh menghapus data yang belum aktif/selesai agar riwayat transaksi aman
      if (!["MENGAJUKAN", "DITOLAK", "BATAL"].includes(sewa.status)) {
        return NextResponse.json(
          { error: "Sewa yang sedang berjalan atau selesai tidak boleh dihapus. Gunakan aksi BATAL terlebih dulu." },
          { status: 409 }
        );
      }

      if (sewa.tagihan.some((t) => ["LUNAS", "MENUNGGU_VERIFIKASI"].includes(t.status))) {
        return NextResponse.json(
          { error: "Sewa yang memiliki tagihan LUNAS atau MENUNGGU_VERIFIKASI tidak boleh dihapus." },
          { status: 409 }
        );
      }
    }

    // Tagihan terkait yang belum lunas ikut terhapus otomatis karena onDelete: Cascade di schema.prisma
    await prisma.sewa.delete({ where: { id: sewaId } });

    return NextResponse.json({
      message: "Data pengajuan sewa berhasil dihapus.",
    });
  } catch (error) {
    console.error("[DELETE /api/sewa/[id]]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus data sewa." },
      { status: 500 }
    );
  }
}
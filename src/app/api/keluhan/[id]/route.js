/**
 * src/app/api/keluhan/[id]/route.js
 * Endpoint detail keluhan (Fitur 5):
 * - GET    /api/keluhan/:id : detail (ADMIN semua, PENGELOLA yang sudah direkap, PENYEWA miliknya)
 * - PATCH  /api/keluhan/:id : ubah status (ADMIN: verifikasi/rekap, PENGELOLA: proses/selesai)
 * - DELETE /api/keluhan/:id : hapus keluhan milik sendiri yang masih DIAJUKAN (PENYEWA)
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionDanRole } from "@/lib/sewa-server";
import {
  TRANSISI_STATUS,
  periodeRekapSekarang,
  validasiPerubahanStatus,
} from "@/lib/keluhan-helper";

const STATUS_UNTUK_PENGELOLA = ["TEREKAP", "DIPROSES", "SELESAI"];

const SERTAKAN_RELASI = {
  sewa: {
    select: {
      id: true,
      penyewa: { select: { id: true, nama: true, noHp: true, userId: true } },
      kamar: { select: { id: true, nomor: true } },
    },
  },
  ditanganiOleh: { select: { id: true, name: true } },
};

// Next.js 16: params berupa Promise. Mengembalikan angka ID atau null bila tidak valid.
async function bacaId(params) {
  const { id } = await params;
  const angka = Number(id);
  return Number.isInteger(angka) && angka > 0 ? angka : null;
}

const jsonError = (pesan, status, ekstra = {}) =>
  NextResponse.json({ error: pesan, ...ekstra }, { status });

// Boleh tidaknya role melihat keluhan ini? (false => dianggap tidak ada / 404)
function bolehLihat(role, session, keluhan) {
  if (role === "ADMIN") return true;
  if (role === "PENGELOLA")
    return STATUS_UNTUK_PENGELOLA.includes(keluhan.status);
  if (role === "PENYEWA")
    return keluhan.sewa.penyewa.userId === session.user.id;
  return false;
}

export async function GET(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) return jsonError("Silakan login terlebih dahulu.", 401);
    const { session, role } = authInfo;

    const id = await bacaId(params);
    if (!id) return jsonError("ID keluhan tidak valid.", 400);

    const keluhan = await prisma.keluhan.findUnique({
      where: { id },
      include: SERTAKAN_RELASI,
    });

    if (!keluhan || !bolehLihat(role, session, keluhan)) {
      return jsonError("Keluhan tidak ditemukan.", 404);
    }

    return NextResponse.json({ data: keluhan });
  } catch (error) {
    console.error("[GET /api/keluhan/[id]]", error);
    return jsonError("Terjadi kesalahan saat mengambil detail keluhan.", 500);
  }
}

export async function PATCH(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) return jsonError("Silakan login terlebih dahulu.", 401);
    const { session, role } = authInfo;

    // Hanya ADMIN dan PENGELOLA yang punya alur perubahan status
    const aturanRole = TRANSISI_STATUS[role];
    if (!aturanRole) {
      return jsonError(
        "Role kamu tidak berwenang mengubah status keluhan.",
        403,
      );
    }

    const id = await bacaId(params);
    if (!id) return jsonError("ID keluhan tidak valid.", 400);

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonError("Body request harus berupa JSON yang valid.", 400);
    }

    const hasil = validasiPerubahanStatus(body);
    if (!hasil.ok) {
      return jsonError("Data perubahan status tidak valid.", 400, {
        errors: hasil.errors,
      });
    }
    const { status: tujuan, catatan } = hasil.data;

    // Alasan penolakan dan catatan perbaikan wajib diisi
    if (
      (tujuan === "DITOLAK" || tujuan === "SELESAI") &&
      (!catatan || catatan.length < 5)
    ) {
      return jsonError("Catatan wajib diisi (minimal 5 karakter).", 400, {
        errors: { catatan: "Catatan wajib diisi (minimal 5 karakter)." },
      });
    }

    const keluhan = await prisma.keluhan.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    // PENGELOLA tidak boleh tahu keluhan yang belum direkap
    if (
      !keluhan ||
      (role === "PENGELOLA" && !STATUS_UNTUK_PENGELOLA.includes(keluhan.status))
    ) {
      return jsonError("Keluhan tidak ditemukan.", 404);
    }

    // Cek apakah perpindahan status ini diizinkan untuk role tersebut
    const tujuanValid = aturanRole[keluhan.status] ?? [];
    if (!tujuanValid.includes(tujuan)) {
      return jsonError(
        `Status ${keluhan.status} tidak dapat diubah menjadi ${tujuan} oleh ${role}.`,
        409,
      );
    }

    // Data yang ikut diubah bergantung pada status tujuan
    const data = { status: tujuan };
    if (tujuan === "TEREKAP") data.periodeRekap = periodeRekapSekarang();
    if (tujuan === "DITOLAK") data.catatanPerbaikan = catatan;
    if (tujuan === "DIPROSES") data.ditanganiOlehId = session.user.id;
    if (tujuan === "SELESAI") {
      data.catatanPerbaikan = catatan;
      data.ditanganiOlehId = session.user.id;
    }

    // updateMany + syarat status lama: bila dua orang mengubah bersamaan, hanya satu yang berhasil
    const diubah = await prisma.keluhan.updateMany({
      where: { id, status: keluhan.status },
      data,
    });
    if (diubah.count === 0) {
      return jsonError(
        "Status keluhan sudah berubah. Muat ulang lalu coba lagi.",
        409,
      );
    }

    const terbaru = await prisma.keluhan.findUnique({
      where: { id },
      include: SERTAKAN_RELASI,
    });

    return NextResponse.json({
      message: "Status keluhan berhasil diperbarui.",
      data: terbaru,
    });
  } catch (error) {
    console.error("[PATCH /api/keluhan/[id]]", error);
    return jsonError("Terjadi kesalahan saat memperbarui keluhan.", 500);
  }
}

export async function DELETE(request, { params }) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) return jsonError("Silakan login terlebih dahulu.", 401);
    const { session, role } = authInfo;

    if (role !== "PENYEWA") {
      return jsonError("Hanya PENYEWA yang dapat menghapus keluhannya.", 403);
    }

    const id = await bacaId(params);
    if (!id) return jsonError("ID keluhan tidak valid.", 400);

    const keluhan = await prisma.keluhan.findUnique({
      where: { id },
      include: SERTAKAN_RELASI,
    });

    // Bukan milik penyewa ini => pura-pura tidak ada
    if (!keluhan || !bolehLihat(role, session, keluhan)) {
      return jsonError("Keluhan tidak ditemukan.", 404);
    }

    if (keluhan.status !== "DIAJUKAN") {
      return jsonError("Keluhan yang sudah diproses tidak dapat dihapus.", 409);
    }

    // TODO (langkah foto): hapus juga file foto di Supabase Storage bila ada
    const dihapus = await prisma.keluhan.deleteMany({
      where: { id, status: "DIAJUKAN" },
    });
    if (dihapus.count === 0) {
      return jsonError(
        "Status keluhan sudah berubah. Muat ulang lalu coba lagi.",
        409,
      );
    }

    return NextResponse.json({ message: "Keluhan berhasil dihapus." });
  } catch (error) {
    console.error("[DELETE /api/keluhan/[id]]", error);
    return jsonError("Terjadi kesalahan saat menghapus keluhan.", 500);
  }
}

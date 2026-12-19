/**
 * src/app/api/keluhan/route.js
 * Endpoint daftar & pengajuan keluhan (Fitur 5):
 * - GET  /api/keluhan : ADMIN lihat semua, PENYEWA lihat miliknya,
 *                       PENGELOLA hanya yang sudah direkap (TEREKAP/DIPROSES/SELESAI).
 *                       Mendukung ?status= dan ?cari=
 * - POST /api/keluhan : Pengajuan keluhan baru khusus PENYEWA (status awal: DIAJUKAN).
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionDanRole } from "@/lib/sewa-server";
import { LABEL_STATUS_KELUHAN, validasiKeluhan } from "@/lib/keluhan-helper";
import { cekSyaratKeluhan } from "@/lib/keluhan-server";

const STATUS_UNTUK_PENGELOLA = ["TEREKAP", "DIPROSES", "SELESAI"];

const SERTAKAN_RELASI = {
  sewa: {
    select: {
      id: true,
      penyewa: { select: { id: true, nama: true, noHp: true } },
      kamar: { select: { id: true, nomor: true } },
    },
  },
  ditanganiOleh: { select: { id: true, name: true } },
};

export async function GET(request) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 },
      );
    }
    const { session, role } = authInfo;

    // Validasi filter ?status= dan baca ?cari=
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const cari = (searchParams.get("cari") || "").trim();

    if (
      statusParam &&
      !Object.keys(LABEL_STATUS_KELUHAN).includes(statusParam)
    ) {
      return NextResponse.json(
        { error: `Status '${statusParam}' tidak valid.` },
        { status: 400 },
      );
    }

    // Filter dasar menurut role
    let filterRole = {};
    if (role === "PENGELOLA") {
      filterRole = { status: { in: STATUS_UNTUK_PENGELOLA } };
      // Pengelola tidak boleh meminta status di luar jatahnya
      if (statusParam && !STATUS_UNTUK_PENGELOLA.includes(statusParam)) {
        return NextResponse.json(
          { error: "Akses ditolak untuk status tersebut." },
          { status: 403 },
        );
      }
    } else if (role === "PENYEWA") {
      const penyewa = await prisma.penyewa.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (!penyewa) return NextResponse.json({ data: [] });
      filterRole = { sewa: { penyewaId: penyewa.id } };
    }

    const where = {
      ...filterRole,
      ...(statusParam ? { status: statusParam } : {}),
      ...(cari
        ? {
            OR: [
              { isi: { contains: cari, mode: "insensitive" } },
              { kategori: { contains: cari, mode: "insensitive" } },
              {
                sewa: {
                  kamar: { nomor: { contains: cari, mode: "insensitive" } },
                },
              },
              ...(role !== "PENYEWA"
                ? [
                    {
                      sewa: {
                        penyewa: {
                          nama: { contains: cari, mode: "insensitive" },
                        },
                      },
                    },
                  ]
                : []),
            ],
          }
        : {}),
    };

    const daftarKeluhan = await prisma.keluhan.findMany({
      where,
      include: SERTAKAN_RELASI,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: daftarKeluhan });
  } catch (error) {
    console.error("[GET /api/keluhan]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengambil data keluhan." },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const authInfo = await getSessionDanRole();
    if (!authInfo) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 },
      );
    }
    const { session, role } = authInfo;

    if (role !== "PENYEWA") {
      return NextResponse.json(
        { error: "Hanya akun PENYEWA yang dapat mengajukan keluhan." },
        { status: 403 },
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Body request harus berupa JSON yang valid." },
        { status: 400 },
      );
    }

    const hasilValidasi = validasiKeluhan(body);
    if (!hasilValidasi.ok) {
      return NextResponse.json(
        { error: "Data keluhan tidak valid.", errors: hasilValidasi.errors },
        { status: 400 },
      );
    }

    // Syarat bisnis: sewa AKTIF dan tagihan lunas
    const syarat = await cekSyaratKeluhan(session.user.id);
    if (!syarat.ok) {
      return NextResponse.json(
        { error: syarat.pesan },
        { status: syarat.status },
      );
    }

    const keluhanBaru = await prisma.keluhan.create({
      data: {
        sewaId: syarat.sewa.id,
        kategori: hasilValidasi.data.kategori,
        isi: hasilValidasi.data.isi,
      },
      include: SERTAKAN_RELASI,
    });

    return NextResponse.json(
      {
        message: "Keluhan berhasil dikirim. Menunggu verifikasi admin.",
        data: keluhanBaru,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/keluhan]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan keluhan." },
      { status: 500 },
    );
  }
}

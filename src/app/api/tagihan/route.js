// src/app/api/tagihan/route.js
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { galat, ambilPengguna } from "@/lib/api-tagihan";
import { terbitkanTagihanBulanan, sinkronTagihan } from "@/lib/tagihan";

const STATUS = ["BELUM_BAYAR", "MENUNGGU_VERIFIKASI", "LUNAS", "TERLAMBAT"];

export async function GET(request) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (!["ADMIN", "PENYEWA"].includes(user.role))
    return galat(403, "Tidak punya akses");

  const { searchParams } = new URL(request.url);
  const cari = (searchParams.get("cari") || "").trim();
  const status = searchParams.get("status");
  if (status && !STATUS.includes(status))
    return galat(400, "Status tidak valid");

  const hal = Math.max(1, Number(searchParams.get("hal")) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number(searchParams.get("limit")) || 10),
  );

  await sinkronTagihan();

  const where = {
    ...(user.role === "PENYEWA"
      ? { sewa: { penyewa: { userId: user.id } } }
      : {}),
    ...(status ? { status } : {}),
    ...(cari
      ? {
          OR: [
            { periode: { contains: cari, mode: "insensitive" } },
            {
              sewa: {
                penyewa: { nama: { contains: cari, mode: "insensitive" } },
              },
            },
            {
              sewa: {
                kamar: { nomor: { contains: cari, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };

  const [total, data] = await Promise.all([
    prisma.tagihan.count({ where }),
    prisma.tagihan.findMany({
      where,
      include: {
        sewa: {
          include: {
            penyewa: { select: { nama: true } },
            kamar: { select: { nomor: true } },
          },
        },
      },
      orderBy: [{ jatuhTempo: "desc" }, { id: "desc" }],
      skip: (hal - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({ data, meta: { total, hal, limit } });
}

const skemaPost = z.object({
  sewaId: z.number().int().positive(),
  bulanKe: z.number().int().min(2).optional(),
});

export async function POST(request) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (user.role !== "ADMIN")
    return galat(403, "Hanya Admin yang boleh menerbitkan tagihan");

  let body;
  try {
    body = await request.json();
  } catch {
    return galat(400, "Body harus berupa JSON");
  }

  const hasil = skemaPost.safeParse(body);
  if (!hasil.success) {
    return galat(400, `Data tidak valid: ${hasil.error.issues[0].message}`);
  }

  const { sewaId, bulanKe } = hasil.data;
  const r = await terbitkanTagihanBulanan(sewaId, { bulanKe });

  if (r.dibuat) return NextResponse.json({ data: r.tagihan }, { status: 201 });
  if (r.alasan === "Sewa tidak ditemukan") return galat(404, r.alasan);
  if (r.alasan === "Tagihan periode ini sudah ada") return galat(409, r.alasan);
  return galat(400, r.alasan);
}

// src/app/api/tagihan/[id]/route.js
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { galat, ambilPengguna } from "@/lib/api-tagihan";
import { hapusBuktiTransfer } from "@/lib/storage";

const STATUS = ["BELUM_BAYAR", "MENUNGGU_VERIFIKASI", "LUNAS", "TERLAMBAT"];

async function ambilId(params) {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(request, { params }) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (!["ADMIN", "PENYEWA"].includes(user.role))
    return galat(403, "Tidak punya akses");

  const id = await ambilId(params);
  if (!id) return galat(400, "ID tidak valid");

  const tagihan = await prisma.tagihan.findFirst({
    where: {
      id,
      ...(user.role === "PENYEWA"
        ? { sewa: { penyewa: { userId: user.id } } }
        : {}),
    },
    include: {
      pembayaran: { orderBy: { tglBayar: "desc" } },
      sewa: {
        include: {
          penyewa: { select: { nama: true } },
          kamar: { select: { nomor: true } },
        },
      },
    },
  });
  if (!tagihan) return galat(404, "Tagihan tidak ditemukan");

  return NextResponse.json({ data: tagihan });
}

const skemaPatch = z
  .object({
    status: z.enum(STATUS).optional(),
    jatuhTempo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "jatuhTempo harus berformat YYYY-MM-DD")
      .optional(),
  })
  .refine((d) => d.status || d.jatuhTempo, {
    message: "Isi minimal satu field: status atau jatuhTempo",
  });

export async function PATCH(request, { params }) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (user.role !== "ADMIN")
    return galat(403, "Hanya Admin yang boleh mengubah tagihan");

  const id = await ambilId(params);
  if (!id) return galat(400, "ID tidak valid");

  let body;
  try {
    body = await request.json();
  } catch {
    return galat(400, "Body harus berupa JSON");
  }

  const hasil = skemaPatch.safeParse(body);
  if (!hasil.success) {
    return galat(400, `Data tidak valid: ${hasil.error.issues[0].message}`);
  }

  const ada = await prisma.tagihan.findUnique({ where: { id } });
  if (!ada) return galat(404, "Tagihan tidak ditemukan");

  const { status, jatuhTempo } = hasil.data;
  const data = {};
  if (status) data.status = status;
  if (jatuhTempo) {
    const tgl = new Date(`${jatuhTempo}T00:00:00.000Z`);
    if (Number.isNaN(tgl.getTime())) return galat(400, "Tanggal tidak valid");
    data.jatuhTempo = tgl;
  }

  const diperbarui = await prisma.tagihan.update({ where: { id }, data });
  return NextResponse.json({ data: diperbarui });
}

export async function DELETE(request, { params }) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (user.role !== "ADMIN")
    return galat(403, "Hanya Admin yang boleh menghapus tagihan");

  const id = await ambilId(params);
  if (!id) return galat(400, "ID tidak valid");

  const tagihan = await prisma.tagihan.findUnique({
    where: { id },
    include: { pembayaran: true },
  });
  if (!tagihan) return galat(404, "Tagihan tidak ditemukan");
  if (tagihan.status === "LUNAS") {
    return galat(409, "Tagihan yang sudah lunas tidak boleh dihapus");
  }

  // Hapus file bukti di Storage dulu (gagal hapus file tidak menghentikan proses)
  for (const p of tagihan.pembayaran) {
    try {
      await hapusBuktiTransfer(p.buktiTransfer);
    } catch (e) {
      console.error("Gagal hapus file bukti:", e.message);
    }
  }

  await prisma.tagihan.delete({ where: { id } }); // pembayaran ikut terhapus (cascade)
  return NextResponse.json({ pesan: "Tagihan berhasil dihapus" });
}

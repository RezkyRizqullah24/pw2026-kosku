import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bacaBody, cekAdmin, galatSimpan } from "@/lib/api-kamar";

// GET /api/kamar?cari=A-1
export async function GET(request) {
  const cari = new URL(request.url).searchParams.get("cari")?.trim() ?? "";
  const data = await prisma.kamar.findMany({
    where: { nomor: { contains: cari, mode: "insensitive" } },
    include: { fasilitas: true },
    orderBy: { nomor: "asc" },
  });
  return NextResponse.json({ data });
}

export async function POST(request) {
  const ditolak = await cekAdmin();
  if (ditolak) return ditolak;

  const { respons, data, fasilitas = [] } = await bacaBody(request);
  if (respons) return respons;

  try {
    const kamar = await prisma.kamar.create({
      data: { ...data, fasilitas: { connect: fasilitas } },
      include: { fasilitas: true },
    });
    return NextResponse.json({ data: kamar }, { status: 201 });
  } catch (error) {
    return galatSimpan(error);
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  bacaBody,
  cekAdmin,
  galatSimpan,
  gagal,
  idValid,
} from "@/lib/api-kamar";
import { hapusFoto } from "@/lib/foto-kamar";

async function cariKamar(params) {
  const id = Number((await params).id);
  if (!idValid(id)) return null;
  return prisma.kamar.findUnique({
    where: { id },
    include: { fasilitas: true },
  });
}

const tidakAda = () => gagal("Kamar tidak ditemukan.", 404);

export async function GET(_request, { params }) {
  const kamar = await cariKamar(params);
  return kamar ? NextResponse.json({ data: kamar }) : tidakAda();
}

export async function PATCH(request, { params }) {
  const ditolak = await cekAdmin();
  if (ditolak) return ditolak;

  const kamar = await cariKamar(params);
  if (!kamar) return tidakAda();

  const { respons, data, fasilitas } = await bacaBody(request, true);
  if (respons) return respons;

  try {
    const baru = await prisma.kamar.update({
      where: { id: kamar.id },
      data: { ...data, ...(fasilitas && { fasilitas: { set: fasilitas } }) },
      include: { fasilitas: true },
    });
    return NextResponse.json({ data: baru });
  } catch (error) {
    return galatSimpan(error);
  }
}

export async function DELETE(_request, { params }) {
  const ditolak = await cekAdmin();
  if (ditolak) return ditolak;

  const kamar = await cariKamar(params);
  if (!kamar) return tidakAda();

  if (await prisma.sewa.count({ where: { kamarId: kamar.id } })) {
    return gagal("Kamar punya riwayat sewa, tidak bisa dihapus.", 409);
  }

  try {
    await prisma.kamar.delete({ where: { id: kamar.id } });
  } catch (error) {
    return galatSimpan(error);
  }
  await hapusFoto(kamar.fotoUrl);
  return NextResponse.json({ message: "Kamar dihapus." });
}

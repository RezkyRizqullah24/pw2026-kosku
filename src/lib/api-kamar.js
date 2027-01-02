// Bantuan untuk REST API kamar
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionDanRole } from "@/lib/sewa-server";
import { kamarSchema } from "@/lib/kamar-helper";

export const gagal = (error, status) =>
  NextResponse.json({ error }, { status });

export const idValid = (id) =>
  Number.isInteger(id) && id > 0 && id <= 2147483647;

// null berarti boleh lanjut
export async function cekAdmin() {
  const info = await getSessionDanRole();
  if (!info) return gagal("Silakan login terlebih dahulu.", 401);
  if (info.role !== "ADMIN")
    return gagal("Hanya admin yang boleh mengubah kamar.", 403);
  return null;
}

const schema = kamarSchema.extend({
  fasilitasId: z
    .array(z.number().int().positive(), {
      message: "fasilitasId harus daftar angka",
    })
    .optional(),
});

// sebagian = true dipakai PATCH, karena boleh mengirim sebagian isian saja
export async function bacaBody(request, sebagian = false) {
  const body = await request.json().catch(() => null);
  if (!body) return { respons: gagal("Body harus berupa JSON.", 400) };

  const cek = (sebagian ? schema.partial() : schema).safeParse(body);
  if (!cek.success) return { respons: gagal(cek.error.issues[0].message, 400) };
  if (Object.keys(cek.data).length === 0)
    return { respons: gagal("Tidak ada data yang diubah.", 400) };

  const { fasilitasId, ...data } = cek.data;
  return { data, fasilitas: fasilitasId?.map((id) => ({ id })) };
}

export function galatSimpan(error) {
  if (error.code === "P2002") return gagal("Nomor kamar sudah dipakai.", 400);
  if (error.code === "P2025") return gagal("Fasilitas tidak ditemukan.", 400);
  console.error("API kamar:", error);
  return gagal("Terjadi kesalahan di server.", 500);
}

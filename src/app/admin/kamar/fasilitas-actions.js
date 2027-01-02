"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { fasilitasSchema } from "@/lib/kamar-helper";

// Satu fungsi untuk tambah, ubah, dan hapus fasilitas
export async function kelolaFasilitas(_state, formData) {
  await wajibRole(["ADMIN"]);
  const id = Number(formData.get("id")); // 0 berarti fasilitas baru

  try {
    if (formData.get("aksi") === "hapus") {
      await prisma.fasilitas.delete({ where: { id } });
    } else {
      const cek = fasilitasSchema.safeParse({ nama: formData.get("nama") });
      if (!cek.success) return { pesan: cek.error.issues[0].message };
      if (id) await prisma.fasilitas.update({ where: { id }, data: cek.data });
      else await prisma.fasilitas.create({ data: cek.data });
    }
  } catch (error) {
    if (error.code === "P2002") return { pesan: "Nama fasilitas sudah ada" };
    return { pesan: "Fasilitas gagal disimpan atau dihapus" };
  }

  revalidatePath("/admin/kamar");
  return { pesan: "" };
}

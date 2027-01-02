"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { kamarSchema } from "@/lib/kamar-helper";

export async function simpanKamar(_state, formData) {
  await wajibRole(["ADMIN"]);
  const id = Number(formData.get("id")); // 0 berarti kamar baru
  const nilai = Object.fromEntries(formData);
  nilai.fasilitas = formData.getAll("fasilitas").map(Number);

  const cek = kamarSchema.safeParse(nilai);
  if (!cek.success) return { pesan: cek.error.issues[0].message, nilai };

  const fasilitas = nilai.fasilitas.map((f) => ({ id: f }));
  try {
    if (id) {
      await prisma.kamar.update({
        where: { id },
        data: { ...cek.data, fasilitas: { set: fasilitas } },
      });
    } else {
      await prisma.kamar.create({
        data: { ...cek.data, fasilitas: { connect: fasilitas } },
      });
    }
  } catch (error) {
    if (error.code === "P2002")
      return { pesan: "Nomor kamar sudah dipakai", nilai };
    return { pesan: "Kamar gagal disimpan", nilai };
  }

  revalidatePath("/admin/kamar");
  redirect("/admin/kamar");
}

export async function hapusKamar(_state, formData) {
  await wajibRole(["ADMIN"]);
  const id = Number(formData.get("id"));

  if (await prisma.sewa.count({ where: { kamarId: id } })) {
    return { pesan: "Punya riwayat sewa, tidak bisa dihapus" };
  }
  try {
    await prisma.kamar.delete({ where: { id } });
  } catch {
    return { pesan: "Kamar gagal dihapus" };
  }

  revalidatePath("/admin/kamar");
  return { pesan: "" };
}

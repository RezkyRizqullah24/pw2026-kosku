"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { kamarSchema } from "@/lib/kamar-helper";
import { validasiFoto, uploadFoto, hapusFoto } from "@/lib/foto-kamar";

export async function simpanKamar(_state, formData) {
  await wajibRole(["ADMIN"]);
  const id = Number(formData.get("id")); // 0 berarti kamar baru
  const nilai = Object.fromEntries(formData);
  nilai.fasilitas = formData.getAll("fasilitas").map(Number);
  const foto = formData.get("foto");
  delete nilai.foto; // file tidak ikut dikirim balik ke form
  const adaFoto = foto?.size > 0;

  const cek = kamarSchema.safeParse(nilai);
  if (!cek.success) return { pesan: cek.error.issues[0].message, nilai };

  const salah = adaFoto && validasiFoto(foto);
  if (salah) return { pesan: salah, nilai };

  const fasilitas = nilai.fasilitas.map((f) => ({ id: f }));
  let fotoBaru;
  let fotoLama;
  try {
    if (adaFoto) {
      fotoBaru = await uploadFoto(foto);
      cek.data.fotoUrl = fotoBaru;
      if (id)
        fotoLama = (await prisma.kamar.findUnique({ where: { id } }))?.fotoUrl;
    }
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
    console.error("Simpan kamar gagal:", error);
    await hapusFoto(fotoBaru); // jangan tinggalkan file yang tidak terpakai
    if (error.code === "P2002")
      return { pesan: "Nomor kamar sudah dipakai", nilai };
    return { pesan: "Kamar gagal disimpan", nilai };
  }

  await hapusFoto(fotoLama);
  revalidatePath("/admin/kamar");
  redirect("/admin/kamar");
}

export async function hapusKamar(_state, formData) {
  await wajibRole(["ADMIN"]);
  const id = Number(formData.get("id"));

  if (await prisma.sewa.count({ where: { kamarId: id } })) {
    return { pesan: "Punya riwayat sewa, tidak bisa dihapus" };
  }
  let terhapus;
  try {
    terhapus = await prisma.kamar.delete({ where: { id } });
  } catch {
    return { pesan: "Kamar gagal dihapus" };
  }

  await hapusFoto(terhapus.fotoUrl);
  revalidatePath("/admin/kamar");
  return { pesan: "" };
}

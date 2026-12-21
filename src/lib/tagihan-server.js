// src/lib/tagihan-server.js
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "./prisma";
import { wajibRole } from "./auth-helper";
import { uploadBuktiTransfer, validasiBukti } from "./storage";
import { bisaUploadBukti } from "./tagihan-helper";

export async function uploadBuktiAction(formData) {
  const session = await wajibRole(["PENYEWA"]);

  const tagihanId = Number(formData.get("tagihanId"));
  if (!Number.isInteger(tagihanId)) redirect("/penyewa/tagihan");

  // Pastikan tagihan ini milik penyewa yang sedang login
  const tagihan = await prisma.tagihan.findFirst({
    where: { id: tagihanId, sewa: { penyewa: { userId: session.user.id } } },
    include: { sewa: true },
  });
  if (!tagihan) redirect("/penyewa/tagihan");

  const balik = (kunci, pesan) =>
    redirect(
      `/penyewa/tagihan/${tagihanId}?${kunci}=${encodeURIComponent(pesan)}`,
    );

  if (!bisaUploadBukti(tagihan.status)) {
    balik("error", "Tagihan ini sedang diverifikasi atau sudah lunas");
  }

  // Booking awal: tidak boleh upload jika timer sudah habis
  const { sewa } = tagihan;
  if (
    sewa.status === "DISETUJUI" &&
    sewa.bookingExpiredAt &&
    sewa.bookingExpiredAt < new Date()
  ) {
    balik("error", "Waktu booking sudah habis");
  }

  const file = formData.get("bukti");
  const pesanValidasi = validasiBukti(file);
  if (pesanValidasi) balik("error", pesanValidasi);

  let url = null;
  let pesanGagal = null;
  try {
    url = await uploadBuktiTransfer(file, tagihanId);
  } catch (e) {
    pesanGagal = e.message;
  }
  if (pesanGagal) balik("error", pesanGagal);

  await prisma.$transaction([
    prisma.pembayaran.create({ data: { tagihanId, buktiTransfer: url } }),
    prisma.tagihan.update({
      where: { id: tagihanId },
      data: { status: "MENUNGGU_VERIFIKASI" },
    }),
  ]);

  revalidatePath("/penyewa/tagihan");
  revalidatePath(`/penyewa/tagihan/${tagihanId}`);
  balik(
    "sukses",
    "Bukti transfer berhasil diunggah, menunggu verifikasi Admin",
  );
}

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

export async function verifikasiPembayaranAction(formData) {
  await wajibRole(["ADMIN"]);

  const pembayaranId = Number(formData.get("pembayaranId"));
  const aksi = formData.get("aksi");
  const catatan = String(formData.get("catatan") || "").trim();

  const balik = (kunci, pesan) =>
    redirect(`/admin/pembayaran?${kunci}=${encodeURIComponent(pesan)}`);

  if (!Number.isInteger(pembayaranId) || !["VALID", "DITOLAK"].includes(aksi)) {
    balik("error", "Data tidak valid");
  }
  if (aksi === "DITOLAK" && !catatan) {
    balik("error", "Alasan penolakan wajib diisi");
  }

  const pembayaran = await prisma.pembayaran.findUnique({
    where: { id: pembayaranId },
  });
  if (!pembayaran) balik("error", "Pembayaran tidak ditemukan");
  if (pembayaran.statusVerifikasi !== "MENUNGGU") {
    balik("error", "Pembayaran ini sudah diverifikasi");
  }

  // VALID  -> pembayaran VALID, tagihan LUNAS
  // DITOLAK -> pembayaran DITOLAK, tagihan kembali BELUM_BAYAR (penyewa bisa upload ulang)
  await prisma.$transaction([
    prisma.pembayaran.update({
      where: { id: pembayaranId },
      data: {
        statusVerifikasi: aksi,
        catatanTolak: aksi === "DITOLAK" ? catatan : null,
      },
    }),
    prisma.tagihan.update({
      where: { id: pembayaran.tagihanId },
      data: { status: aksi === "VALID" ? "LUNAS" : "BELUM_BAYAR" },
    }),
  ]);

  revalidatePath("/admin/pembayaran");
  revalidatePath("/admin/tagihan");
  revalidatePath("/penyewa/tagihan");
  balik(
    "sukses",
    aksi === "VALID"
      ? "Pembayaran diverifikasi, tagihan lunas"
      : "Pembayaran ditolak, penyewa dapat mengunggah ulang",
  );
}

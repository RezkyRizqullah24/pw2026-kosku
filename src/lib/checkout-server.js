// src/lib/checkout-server.js
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "./prisma";
import { wajibRole } from "./auth-helper";
import {
  hitungDeposit,
  validasiFinalisasiCheckout,
  validasiPengajuanCheckout,
} from "./checkout-helper";

// Error yang pesannya aman ditampilkan ke pengguna
class GagalCheckout extends Error {}

export async function ajukanCheckoutAction(formData) {
  const session = await wajibRole(["PENYEWA"]);
  const balik = (kunci, pesan) =>
    redirect(`/penyewa/checkout?${kunci}=${encodeURIComponent(pesan)}`);

  const hasil = validasiPengajuanCheckout({
    tglKeluar: String(formData.get("tglKeluar") || ""),
  });
  if (!hasil.ok) balik("error", hasil.errors.tglKeluar);

  // Hanya sewa AKTIF milik penyewa yang sedang login
  const sewa = await prisma.sewa.findFirst({
    where: { status: "AKTIF", penyewa: { userId: session.user.id } },
    select: { id: true, tglKeluar: true },
  });
  if (!sewa) balik("error", "Tidak ada sewa aktif yang dapat di-check-out.");
  if (sewa.tglKeluar)
    balik("error", "Check-out sudah diajukan dan menunggu admin.");

  // Syarat status dan tglKeluar kosong ikut di WHERE: pengajuan ganda tidak lolos
  const diubah = await prisma.sewa.updateMany({
    where: { id: sewa.id, status: "AKTIF", tglKeluar: null },
    data: { tglKeluar: hasil.data.tglKeluar },
  });
  if (diubah.count === 0)
    balik("error", "Pengajuan gagal. Muat ulang halaman lalu coba lagi.");

  revalidatePath("/penyewa/checkout");
  revalidatePath("/admin/checkout");
  balik(
    "sukses",
    "Pengajuan check-out terkirim. Menunggu penjadwalan dan pemeriksaan kamar oleh admin.",
  );
}

export async function finalisasiCheckoutAction(formData) {
  await wajibRole(["ADMIN"]);
  const balik = (kunci, pesan) =>
    redirect(`/admin/checkout?${kunci}=${encodeURIComponent(pesan)}`);

  const sewaId = Number(formData.get("sewaId"));
  if (!Number.isInteger(sewaId)) balik("error", "Data tidak valid.");

  if (formData.get("kunciDiterima") !== "on") {
    balik("error", "Konfirmasi bahwa kunci sudah diterima.");
  }

  const validasi = validasiFinalisasiCheckout({
    potonganKerusakan: formData.get("potonganKerusakan"),
  });
  if (!validasi.ok) balik("error", Object.values(validasi.errors)[0]);

  let ringkasan = null;
  let pesanGagal = null;

  try {
    // Satu transaksi: sewa SELESAI dan kamar KOSONG berhasil bersama atau batal bersama
    ringkasan = await prisma.$transaction(async (tx) => {
      const sewa = await tx.sewa.findUnique({
        where: { id: sewaId },
        include: {
          kamar: { select: { id: true, nomor: true, nominalDeposit: true } },
          tagihan: { select: { jumlah: true, status: true } },
        },
      });

      if (!sewa || sewa.status !== "AKTIF" || !sewa.tglKeluar) {
        throw new GagalCheckout(
          "Sewa tidak ditemukan atau belum mengajukan check-out.",
        );
      }

      const hitung = hitungDeposit({
        nominalDeposit: sewa.kamar.nominalDeposit,
        potonganKerusakan: validasi.data.potonganKerusakan,
        tagihan: sewa.tagihan,
      });

      if (hitung.adaMenungguVerifikasi) {
        throw new GagalCheckout(
          "Masih ada bukti pembayaran yang belum diverifikasi. Verifikasi dulu di menu Pembayaran.",
        );
      }

      const diubah = await tx.sewa.updateMany({
        where: { id: sewaId, status: "AKTIF" },
        data: { status: "SELESAI", depositKembali: hitung.depositKembali },
      });
      if (diubah.count === 0) {
        throw new GagalCheckout(
          "Status sewa sudah berubah. Muat ulang halaman.",
        );
      }

      await tx.kamar.update({
        where: { id: sewa.kamar.id },
        data: { status: "KOSONG" },
      });

      return { nomor: sewa.kamar.nomor, hitung };
    });
  } catch (error) {
    if (error instanceof GagalCheckout) {
      pesanGagal = error.message;
    } else {
      console.error("[finalisasiCheckoutAction]", error);
      pesanGagal = "Terjadi kesalahan saat memproses check-out.";
    }
  }
  if (pesanGagal) balik("error", pesanGagal);

  revalidatePath("/admin/checkout");
  revalidatePath("/admin/sewa");
  revalidatePath("/penyewa/checkout");
  balik(
    "sukses",
    `Check-out kamar ${ringkasan.nomor} selesai. Deposit dikembalikan Rp ${ringkasan.hitung.depositKembali.toLocaleString("id-ID")}.`,
  );
}

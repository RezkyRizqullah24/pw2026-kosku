/**
 * src/app/penyewa/ajukan/page.js
 * Halaman Server Component untuk penyewa mengajukan sewa kamar (tanpa KTP/NIK)
 * serta memantau riwayat pengajuan, countdown timer booking 1-2 jam, dan detail kontrak.
 * Mendukung query opsional ?kamarId=2 dari halaman katalog/detail kamar (Fitur 2).
 */

import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { batalkanBookingKadaluarsa } from "@/lib/sewa-server";
import FormAjukanSewa from "@/components/sewa/FormAjukanSewa";
import DaftarRiwayatSewaPenyewa from "@/components/sewa/DaftarRiwayatSewaPenyewa";

// Pastikan halaman selalu membaca kondisi kamar dan status booking terbaru dari database
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ajukan Sewa Kamar | KosKu",
  description:
    "Kirim pengajuan sewa kamar kos secara praktis tanpa NIK atau foto KTP, lengkap dengan timer booking dan pemantauan kontrak.",
};

export default async function AjukanSewaPage({ searchParams }) {
  // 1. Proteksi server-side memakai helper resmi dari Fitur 1
  const session = await wajibRole(["PENYEWA"]);

  // 2. Jalankan auto-batal booking kedaluwarsa sebelum memuat ketersediaan kamar & riwayat
  await batalkanBookingKadaluarsa();

  // 3. Baca query string opsional (?kamarId=...) — di Next.js 16 searchParams wajib di-await
  const query = await searchParams;
  const kamarIdQuery = Number(query?.kamarId);

  // 4. Ambil daftar kamar KOSONG dan profil penyewa (+ riwayat sewanya) secara paralel
  const [daftarKamarRaw, penyewaRaw] = await Promise.all([
    prisma.kamar.findMany({
      where: { status: "KOSONG" },
      include: {
        fasilitas: {
          orderBy: { nama: "asc" },
        },
      },
      orderBy: { nomor: "asc" },
    }),
    prisma.penyewa.findUnique({
      where: { userId: session.user.id },
      include: {
        sewa: {
          include: {
            kamar: {
              include: { fasilitas: true },
            },
            tagihan: {
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  ]);

  // 5. Serialisasi objek Date Prisma menjadi string ISO agar aman dikirim ke Client Component
  const kamarKosong = daftarKamarRaw.map((kamar) => ({
    id: kamar.id,
    nomor: kamar.nomor,
    hargaPerBulan: kamar.hargaPerBulan,
    nominalDeposit: kamar.nominalDeposit,
    status: kamar.status,
    fasilitas: kamar.fasilitas.map((fas) => ({ id: fas.id, nama: fas.nama })),
  }));

  const profilPenyewa = penyewaRaw
    ? {
        id: penyewaRaw.id,
        nama: penyewaRaw.nama,
        tanggalLahir: penyewaRaw.tanggalLahir.toISOString(),
        noHp: penyewaRaw.noHp,
        email: penyewaRaw.email,
        alamatAsal: penyewaRaw.alamatAsal,
        kontakDarurat: penyewaRaw.kontakDarurat,
        pekerjaan: penyewaRaw.pekerjaan,
      }
    : null;

  const daftarSewa = penyewaRaw
    ? penyewaRaw.sewa.map((sewa) => ({
        id: sewa.id,
        status: sewa.status,
        tglMasuk: sewa.tglMasuk.toISOString(),
        durasiBulan: sewa.durasiBulan,
        bookingExpiredAt: sewa.bookingExpiredAt
          ? sewa.bookingExpiredAt.toISOString()
          : null,
        noKontrak: sewa.noKontrak,
        tglKontrak: sewa.tglKontrak ? sewa.tglKontrak.toISOString() : null,
        jumlahKunci: sewa.jumlahKunci,
        beritaAcara: sewa.beritaAcara,
        tglKeluar: sewa.tglKeluar ? sewa.tglKeluar.toISOString() : null,
        alasanTolak: sewa.alasanTolak,
        kamar: {
          id: sewa.kamar.id,
          nomor: sewa.kamar.nomor,
          hargaPerBulan: sewa.kamar.hargaPerBulan,
          nominalDeposit: sewa.kamar.nominalDeposit,
        },
        tagihan: sewa.tagihan.map((t) => ({
          id: t.id,
          jenisTagihan: t.jenisTagihan,
          periode: t.periode,
          jumlah: t.jumlah,
          jatuhTempo: t.jatuhTempo.toISOString(),
          status: t.status,
        })),
      }))
    : [];

  // Gunakan kamarId dari URL hanya jika ID tersebut memang termasuk kamar KOSONG saat ini
  const kamarIdAwal =
    Number.isInteger(kamarIdQuery) &&
    kamarKosong.some((kamar) => kamar.id === kamarIdQuery)
      ? kamarIdQuery
      : null;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header Halaman */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengajuan & Status Sewa
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ajukan sewa kamar baru secara mudah dan pantau seluruh tahapan booking hingga serah terima kunci.
        </p>
      </div>

      {/* Form Pengajuan Sewa Baru */}
      <FormAjukanSewa
        kamarKosong={kamarKosong}
        profilPenyewa={profilPenyewa}
        userDefault={{
          name: session.user?.name || "",
          email: session.user?.email || "",
        }}
        kamarIdAwal={kamarIdAwal}
      />

      {/* Daftar Riwayat & Status Pengajuan */}
      <DaftarRiwayatSewaPenyewa daftarSewa={daftarSewa} />
    </div>
  );
}
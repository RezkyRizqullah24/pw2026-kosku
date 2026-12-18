/**
 * src/app/admin/sewa/[id]/page.js
 * Halaman detail & pengelolaan satu transaksi sewa oleh ADMIN:
 * menampilkan data penyewa (tanpa KTP), detail kamar, countdown booking 1-2 jam,
 * riwayat tagihan, tautan cetak kontrak & BA serah terima kunci, serta panel aksi.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BedDouble,
  FileText,
  KeyRound,
  User,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { batalkanBookingKadaluarsa } from "@/lib/sewa-server";
import {
  LABEL_STATUS_SEWA,
  formatRupiah,
  formatTanggalIndo,
  hitungTglSelesai,
} from "@/lib/sewa-helper";
import CountdownBooking from "@/components/sewa/CountdownBooking";
import PanelAksiAdminSewa from "@/components/sewa/PanelAksiAdminSewa";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Detail Sewa | KosKu",
  description:
    "Kelola verifikasi pengajuan, kontrak, dan serah terima kunci kamar.",
};

export default async function AdminDetailSewaPage({ params }) {
  await wajibRole(["ADMIN"]);

  const { id } = await params;
  if (!/^\d+$/.test(String(id ?? ""))) {
    notFound();
  }
  const sewaId = Number(id);

  await batalkanBookingKadaluarsa();

  const sewaRaw = await prisma.sewa.findUnique({
    where: { id: sewaId },
    include: {
      penyewa: true,
      kamar: {
        include: { fasilitas: { orderBy: { nama: "asc" } } },
      },
      tagihan: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!sewaRaw) {
    notFound();
  }

  // Serialisasi objek Date menjadi string ISO sebelum dikirim ke Client Component
  const sewa = {
    id: sewaRaw.id,
    status: sewaRaw.status,
    tglMasuk: sewaRaw.tglMasuk.toISOString(),
    durasiBulan: sewaRaw.durasiBulan,
    bookingExpiredAt: sewaRaw.bookingExpiredAt
      ? sewaRaw.bookingExpiredAt.toISOString()
      : null,
    noKontrak: sewaRaw.noKontrak,
    tglKontrak: sewaRaw.tglKontrak ? sewaRaw.tglKontrak.toISOString() : null,
    jumlahKunci: sewaRaw.jumlahKunci,
    beritaAcara: sewaRaw.beritaAcara,
    tglKeluar: sewaRaw.tglKeluar ? sewaRaw.tglKeluar.toISOString() : null,
    alasanTolak: sewaRaw.alasanTolak,
    penyewa: {
      id: sewaRaw.penyewa.id,
      nama: sewaRaw.penyewa.nama,
      tanggalLahir: sewaRaw.penyewa.tanggalLahir.toISOString(),
      noHp: sewaRaw.penyewa.noHp,
      email: sewaRaw.penyewa.email,
      alamatAsal: sewaRaw.penyewa.alamatAsal,
      kontakDarurat: sewaRaw.penyewa.kontakDarurat,
      pekerjaan: sewaRaw.penyewa.pekerjaan,
    },
    kamar: {
      id: sewaRaw.kamar.id,
      nomor: sewaRaw.kamar.nomor,
      status: sewaRaw.kamar.status,
      hargaPerBulan: sewaRaw.kamar.hargaPerBulan,
      nominalDeposit: sewaRaw.kamar.nominalDeposit,
      fasilitas: sewaRaw.kamar.fasilitas.map((f) => ({ id: f.id, nama: f.nama })),
    },
    tagihan: sewaRaw.tagihan.map((t) => ({
      id: t.id,
      jenisTagihan: t.jenisTagihan,
      periode: t.periode,
      jumlah: t.jumlah,
      jatuhTempo: t.jatuhTempo.toISOString(),
      status: t.status,
    })),
  };

  const infoStatus = LABEL_STATUS_SEWA[sewa.status] || {
    label: sewa.status,
    warna: "bg-slate-100 text-slate-700 border-slate-200",
  };
  const tagihanAwal = sewa.tagihan.find((t) => t.jenisTagihan === "AWAL") || null;
  const perkiraanSelesai = hitungTglSelesai(sewa.tglMasuk, sewa.durasiBulan);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Navigasi Kembali & Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/sewa"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Sewa
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sewa #{sewa.id} — Kamar {sewa.kamar.nomor}
            </h1>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${infoStatus.warna}`}
            >
              {infoStatus.label}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Atas nama <strong>{sewa.penyewa.nama}</strong> · Masuk{" "}
            {formatTanggalIndo(sewa.tglMasuk)} ({sewa.durasiBulan} bulan)
          </p>
        </div>

        {/* Tautan cepat ke Dokumen Kontrak & Berita Acara */}
        <div className="flex flex-wrap items-center gap-2">
          {sewa.noKontrak ? (
            <Link
              href={`/admin/sewa/${sewa.id}/kontrak`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5 text-teal-600" />
              Dokumen Kontrak
            </Link>
          ) : null}

          {sewa.jumlahKunci ? (
            <Link
              href={`/admin/sewa/${sewa.id}/serah-terima`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5 text-emerald-600" />
              BA Serah Terima Kunci
            </Link>
          ) : null}
        </div>
      </div>

      {/* Countdown Booking jika status DISETUJUI */}
      {sewa.status === "DISETUJUI" ? (
        <CountdownBooking
          bookingExpiredAt={sewa.bookingExpiredAt}
          statusTagihanAwal={tagihanAwal?.status || null}
        />
      ) : null}

      {/* Alasan Penolakan / Pembatalan */}
      {(sewa.status === "DITOLAK" || sewa.status === "BATAL") &&
      sewa.alasanTolak ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span className="font-semibold">Alasan / Catatan:</span>{" "}
          {sewa.alasanTolak}
        </div>
      ) : null}

      {/* Panel Aksi Admin */}
      <PanelAksiAdminSewa sewa={sewa} />

      {/* Ringkasan Detail Penyewa & Kamar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <User className="h-4 w-4 text-teal-600" />
            Data Penyewa (Tanpa KTP / NIK)
          </h2>
          <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Nama Lengkap</dt>
              <dd className="font-medium text-slate-900">{sewa.penyewa.nama}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tanggal Lahir</dt>
              <dd className="font-medium text-slate-900">
                {formatTanggalIndo(sewa.penyewa.tanggalLahir)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">No. HP / WhatsApp</dt>
              <dd className="font-medium text-slate-900">{sewa.penyewa.noHp}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{sewa.penyewa.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Pekerjaan</dt>
              <dd className="font-medium text-slate-900">
                {sewa.penyewa.pekerjaan}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Kontak Darurat</dt>
              <dd className="font-medium text-slate-900">
                {sewa.penyewa.kontakDarurat}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Alamat Asal</dt>
              <dd className="font-medium text-slate-900">
                {sewa.penyewa.alamatAsal}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BedDouble className="h-4 w-4 text-teal-600" />
            Detail Kamar, Kontrak & Kunci
          </h2>
          <dl className="grid grid-cols-2 gap-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Kamar & Status Saat Ini</dt>
              <dd className="font-medium text-slate-900">
                {sewa.kamar.nomor} ({sewa.kamar.status})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Harga Sewa / Bulan</dt>
              <dd className="font-medium text-slate-900">
                {formatRupiah(sewa.kamar.hargaPerBulan)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Deposit Kamar</dt>
              <dd className="font-medium text-slate-900">
                {formatRupiah(sewa.kamar.nominalDeposit)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Perkiraan Selesai</dt>
              <dd className="font-medium text-slate-900">
                {formatTanggalIndo(perkiraanSelesai)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Nomor Kontrak</dt>
              <dd className="font-medium text-slate-900">
                {sewa.noKontrak || "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tanggal Kontrak</dt>
              <dd className="font-medium text-slate-900">
                {formatTanggalIndo(sewa.tglKontrak)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Jumlah Kunci</dt>
              <dd className="font-medium text-slate-900">
                {sewa.jumlahKunci ? `${sewa.jumlahKunci} kunci` : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Tanggal Keluar</dt>
              <dd className="font-medium text-slate-900">
                {formatTanggalIndo(sewa.tglKeluar)}
              </dd>
            </div>
            {sewa.beritaAcara ? (
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Berita Acara Awal</dt>
                <dd className="mt-0.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                  {sewa.beritaAcara}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      {/* Ringkasan Daftar Tagihan Terkait */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Daftar Tagihan Terkait Sewa Ini
          </h2>
          <Link
            href="/admin/tagihan"
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Kelola di Menu Tagihan
          </Link>
        </div>

        {sewa.tagihan.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">
            Belum ada tagihan. Terbitkan kontrak terlebih dahulu untuk membuat
            tagihan AWAL secara otomatis.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">Jenis</th>
                  <th className="px-5 py-2.5 font-semibold">Periode</th>
                  <th className="px-5 py-2.5 font-semibold">Nominal</th>
                  <th className="px-5 py-2.5 font-semibold">Jatuh Tempo</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {sewa.tagihan.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {t.jenisTagihan}
                    </td>
                    <td className="px-5 py-3">{t.periode}</td>
                    <td className="px-5 py-3 font-medium">
                      {formatRupiah(t.jumlah)}
                    </td>
                    <td className="px-5 py-3">
                      {formatTanggalIndo(t.jatuhTempo)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                        {t.status.replaceAll("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
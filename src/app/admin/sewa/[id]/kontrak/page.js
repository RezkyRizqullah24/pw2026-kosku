/**
 * src/app/admin/sewa/[id]/kontrak/page.js
 * Halaman dokumen Surat Perjanjian Sewa Kamar (Kontrak) khusus ADMIN.
 * Menampilkan nomor kontrak, data penyewa (tanpa NIK/KTP), rincian kamar & biaya,
 * ringkasan ketentuan sewa, dan kolom tanda tangan siap cetak / simpan PDF.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import {
  formatRupiah,
  formatTanggalIndo,
  hitungTglSelesai,
} from "@/lib/sewa-helper";
import TombolCetakDokumen from "@/components/sewa/TombolCetakDokumen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dokumen Kontrak Sewa | KosKu",
};

export default async function DokumenKontrakPage({ params }) {
  await wajibRole(["ADMIN"]);

  const { id } = await params;
  if (!/^\d+$/.test(String(id ?? ""))) {
    notFound();
  }

  const sewa = await prisma.sewa.findUnique({
    where: { id: Number(id) },
    include: {
      penyewa: true,
      kamar: { include: { fasilitas: { orderBy: { nama: "asc" } } } },
    },
  });

  if (!sewa) {
    notFound();
  }

  const perkiraanSelesai = hitungTglSelesai(sewa.tglMasuk, sewa.durasiBulan);
  const totalAwal = sewa.kamar.hargaPerBulan + sewa.kamar.nominalDeposit;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Toolbar Navigasi & Cetak */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/admin/sewa/${sewa.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Detail Sewa
        </Link>

        {sewa.noKontrak ? (
          <TombolCetakDokumen label="Cetak / Simpan PDF Kontrak" />
        ) : null}
      </div>

      {!sewa.noKontrak ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
          <p className="font-semibold">Kontrak belum diterbitkan</p>
          <p className="mt-1 text-xs">
            Kembali ke halaman detail sewa dan jalankan aksi{" "}
            <strong>Terbitkan Kontrak & Tagihan Awal</strong> terlebih dahulu.
          </p>
        </div>
      ) : (
        <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800 shadow-xs sm:p-8 print:border-none print:p-0 print:shadow-none">
          <header className="border-b-2 border-slate-800 pb-4 text-center">
            <h1 className="text-xl font-bold uppercase tracking-wide text-slate-900">
              Surat Perjanjian Sewa Kamar Kos
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600">
              KosKu — Sistem Manajemen Hunian Kos
            </p>
            <p className="mt-2 font-mono text-xs font-semibold text-slate-900">
              Nomor Kontrak: {sewa.noKontrak}
            </p>
          </header>

          <p className="leading-relaxed">
            Pada tanggal <strong>{formatTanggalIndo(sewa.tglKontrak)}</strong>,
            telah disepakati perjanjian sewa kamar kos antara{" "}
            <strong>Pengelola / Admin KosKu</strong> (selanjutnya disebut{" "}
            <em>Pihak Pertama</em>) dengan penyewa berikut (selanjutnya disebut{" "}
            <em>Pihak Kedua</em>):
          </p>

          <section className="space-y-2">
            <h2 className="font-semibold text-slate-900">
              1. Data Penyewa (Pihak Kedua)
            </h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="w-44 py-1.5 text-slate-500">Nama Lengkap</td>
                  <td className="py-1.5 font-medium">: {sewa.penyewa.nama}</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Tanggal Lahir</td>
                  <td className="py-1.5">
                    : {formatTanggalIndo(sewa.penyewa.tanggalLahir)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">No. HP / WhatsApp</td>
                  <td className="py-1.5">: {sewa.penyewa.noHp}</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Email</td>
                  <td className="py-1.5">: {sewa.penyewa.email}</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Pekerjaan</td>
                  <td className="py-1.5">: {sewa.penyewa.pekerjaan}</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Kontak Darurat</td>
                  <td className="py-1.5">: {sewa.penyewa.kontakDarurat}</td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Alamat Asal</td>
                  <td className="py-1.5">: {sewa.penyewa.alamatAsal}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-slate-900">
              2. Objek Sewa, Periode & Biaya
            </h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="w-44 py-1.5 text-slate-500">Nomor Kamar</td>
                  <td className="py-1.5 font-semibold">
                    : Kamar {sewa.kamar.nomor}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Fasilitas Kamar</td>
                  <td className="py-1.5">
                    :{" "}
                    {sewa.kamar.fasilitas.length > 0
                      ? sewa.kamar.fasilitas.map((f) => f.nama).join(", ")
                      : "-"}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Periode Sewa</td>
                  <td className="py-1.5">
                    : {formatTanggalIndo(sewa.tglMasuk)} s.d.{" "}
                    {formatTanggalIndo(perkiraanSelesai)} ({sewa.durasiBulan}{" "}
                    bulan)
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Biaya Sewa Bulanan</td>
                  <td className="py-1.5">
                    : {formatRupiah(sewa.kamar.hargaPerBulan)} / bulan
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Uang Deposit</td>
                  <td className="py-1.5">
                    : {formatRupiah(sewa.kamar.nominalDeposit)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 text-slate-500">Total Tagihan Awal</td>
                  <td className="py-1.5 font-semibold">
                    : {formatRupiah(totalAwal)} (sewa bulan ke-1 + deposit)
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-semibold text-slate-900">
              3. Ketentuan Pokok Perjanjian
            </h2>
            <ol className="list-decimal space-y-1 pl-5 leading-relaxed text-slate-700">
              <li>
                Kunci kamar diserahkan setelah pembayaran tagihan awal (sewa
                bulan ke-1 + deposit) diverifikasi lunas oleh Pihak Pertama.
              </li>
              <li>
                Pembayaran sewa bulanan berikutnya wajib dilunasi sebelum jatuh
                tempo; keterlambatan melewati masa tenggang 2 hari akan tercatat
                sebagai tagihan terlambat.
              </li>
              <li>
                Pihak Kedua wajib menjaga kebersihan, ketertiban, serta
                fasilitas kamar dan melaporkan kerusakan melalui menu Keluhan.
              </li>
              <li>
                Uang deposit akan dikembalikan saat proses check-out setelah
                dikurangi potongan kerusakan atau tunggakan (jika ada).
              </li>
            </ol>
          </section>

          <footer className="grid grid-cols-2 gap-8 pt-8 text-center">
            <div>
              <p className="text-xs text-slate-500">Pihak Pertama (Admin)</p>
              <div className="h-20" />
              <p className="border-t border-slate-400 pt-1.5 font-semibold">
                Admin KosKu
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pihak Kedua (Penyewa)</p>
              <div className="h-20" />
              <p className="border-t border-slate-400 pt-1.5 font-semibold">
                {sewa.penyewa.nama}
              </p>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
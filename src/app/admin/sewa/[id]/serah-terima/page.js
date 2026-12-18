/**
 * src/app/admin/sewa/[id]/serah-terima/page.js
 * Halaman dokumen Berita Acara Serah Terima Kunci (BA Awal) khusus ADMIN.
 * Menampilkan nomor kontrak, identitas penyewa, daftar fasilitas kamar,
 * jumlah kunci diserahkan, catatan kondisi kamar, dan kolom tanda tangan.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { formatTanggalIndo } from "@/lib/sewa-helper";
import TombolCetakDokumen from "@/components/sewa/TombolCetakDokumen";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Berita Acara Serah Terima Kunci | KosKu",
};

export default async function BeritaAcaraSerahTerimaPage({ params }) {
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

  const sudahSerahTerima = Boolean(sewa.jumlahKunci && sewa.beritaAcara);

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

        {sudahSerahTerima ? (
          <TombolCetakDokumen label="Cetak / Simpan PDF Berita Acara" />
        ) : null}
      </div>

      {!sudahSerahTerima ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
          <p className="font-semibold">Serah terima kunci belum dicatat</p>
          <p className="mt-1 text-xs">
            Selesaikan pencatatan jumlah kunci dan berita acara di halaman
            detail sewa setelah tagihan awal berstatus <strong>LUNAS</strong>.
          </p>
        </div>
      ) : (
        <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-800 shadow-xs sm:p-8 print:border-none print:p-0 print:shadow-none">
          <header className="border-b-2 border-slate-800 pb-4 text-center">
            <h1 className="text-xl font-bold uppercase tracking-wide text-slate-900">
              Berita Acara Serah Terima Kunci Kamar
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600">
              KosKu — Dokumen Serah Terima Hunian Awal
            </p>
            <p className="mt-2 font-mono text-xs font-semibold text-slate-900">
              Referensi Kontrak: {sewa.noKontrak || "-"}
            </p>
          </header>

          <p className="leading-relaxed">
            Dengan ini dinyatakan bahwa <strong>Admin KosKu</strong> telah
            menyerahkan kunci dan akses kamar kepada penyewa berikut dalam
            keadaan baik dan siap huni:
          </p>

          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="w-48 py-1.5 text-slate-500">Nama Penyewa</td>
                <td className="py-1.5 font-semibold">: {sewa.penyewa.nama}</td>
              </tr>
              <tr>
                <td className="py-1.5 text-slate-500">No. HP / WhatsApp</td>
                <td className="py-1.5">: {sewa.penyewa.noHp}</td>
              </tr>
              <tr>
                <td className="py-1.5 text-slate-500">Nomor Kamar</td>
                <td className="py-1.5 font-semibold">
                  : Kamar {sewa.kamar.nomor}
                </td>
              </tr>
              <tr>
                <td className="py-1.5 text-slate-500">Tanggal Masuk Sewa</td>
                <td className="py-1.5">: {formatTanggalIndo(sewa.tglMasuk)}</td>
              </tr>
              <tr>
                <td className="py-1.5 text-slate-500">
                  Jumlah Kunci Diserahkan
                </td>
                <td className="py-1.5 font-semibold">
                  : {sewa.jumlahKunci} buah kunci
                </td>
              </tr>
            </tbody>
          </table>

          <section className="space-y-2">
            <h2 className="font-semibold text-slate-900">
              Fasilitas Kamar yang Diserahterimakan
            </h2>
            {sewa.kamar.fasilitas.length > 0 ? (
              <ul className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3">
                {sewa.kamar.fasilitas.map((fas) => (
                  <li key={fas.id} className="flex items-center gap-1.5">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-teal-600" />
                    {fas.nama}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                Tidak ada daftar fasilitas tercatat.
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-slate-900">
              Catatan Kondisi Kamar & Berita Acara
            </h2>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 leading-relaxed text-slate-700">
              {sewa.beritaAcara}
            </div>
          </section>

          <p className="text-xs leading-relaxed text-slate-600">
            Demikian berita acara serah terima kunci ini dibuat sebagai bukti
            sah penerimaan kamar dan kunci untuk digunakan sebagaimana mestinya
            hingga proses check-out berakhir.
          </p>

          <footer className="grid grid-cols-2 gap-8 pt-8 text-center">
            <div>
              <p className="text-xs text-slate-500">Yang Menyerahkan (Admin)</p>
              <div className="h-20" />
              <p className="border-t border-slate-400 pt-1.5 font-semibold">
                Admin KosKu
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Yang Menerima (Penyewa)</p>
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
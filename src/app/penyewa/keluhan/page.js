/**
 * src/app/penyewa/keluhan/page.js
 * Halaman Server Component penyewa untuk mengajukan keluhan dan memantau progresnya (Fitur 5).
 */

import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { cekSyaratKeluhan } from "@/lib/keluhan-server";
import {
  KATEGORI_KELUHAN,
  LABEL_KATEGORI_KELUHAN,
  LABEL_STATUS_KELUHAN,
} from "@/lib/keluhan-helper";
import FormKeluhan from "@/components/keluhan/FormKeluhan";

// Selalu baca status keluhan terbaru dari database
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Keluhan Saya | KosKu",
  description: "Ajukan keluhan kamar kos dan pantau progres perbaikannya.",
};

const WARNA_STATUS = {
  DIAJUKAN: "bg-amber-100 text-amber-800",
  DITOLAK: "bg-red-100 text-red-800",
  TEREKAP: "bg-blue-100 text-blue-800",
  DIPROSES: "bg-indigo-100 text-indigo-800",
  SELESAI: "bg-emerald-100 text-emerald-800",
};

export default async function KeluhanPenyewaPage() {
  // 1. Proteksi server-side: hanya PENYEWA
  const session = await wajibRole(["PENYEWA"]);

  // 2. Cek syarat (sewa AKTIF & tagihan lunas) dan ambil riwayat keluhan milik sendiri
  const [syarat, daftarKeluhan] = await Promise.all([
    cekSyaratKeluhan(session.user.id),
    prisma.keluhan.findMany({
      where: { sewa: { penyewa: { userId: session.user.id } } },
      include: { sewa: { select: { kamar: { select: { nomor: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const opsiKategori = KATEGORI_KELUHAN.map((nilai) => ({
    nilai,
    label: LABEL_KATEGORI_KELUHAN[nilai],
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Keluhan Saya
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Laporkan masalah di kamar kosmu dan pantau progres penanganannya.
        </p>
      </div>

      {/* Form hanya tampil bila syarat terpenuhi; jika tidak, tampilkan alasannya */}
      {syarat.ok ? (
        <FormKeluhan
          opsiKategori={opsiKategori}
          nomorKamar={syarat.sewa.kamar.nomor}
        />
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {syarat.pesan}
        </div>
      )}

      {/* Riwayat keluhan */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Riwayat Keluhan
        </h2>

        {daftarKeluhan.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            Belum ada keluhan yang diajukan.
          </p>
        ) : (
          <ul className="space-y-3">
            {daftarKeluhan.map((k) => (
              <li
                key={k.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">
                    {LABEL_KATEGORI_KELUHAN[k.kategori] ?? k.kategori} · Kamar{" "}
                    {k.sewa.kamar.nomor}
                  </p>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${WARNA_STATUS[k.status]}`}
                  >
                    {LABEL_STATUS_KELUHAN[k.status]}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{k.isi}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Diajukan {k.createdAt.toLocaleDateString("id-ID")}
                </p>
                {k.catatanPerbaikan && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                    Catatan perbaikan: {k.catatanPerbaikan}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

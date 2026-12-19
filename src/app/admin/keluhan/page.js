/**
 * src/app/admin/keluhan/page.js
 * Halaman Server Component admin untuk memverifikasi dan merekap keluhan (Fitur 5).
 */

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import {
  LABEL_KATEGORI_KELUHAN,
  LABEL_STATUS_KELUHAN,
} from "@/lib/keluhan-helper";
import AksiKeluhanAdmin from "@/components/keluhan/AksiKeluhanAdmin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verifikasi Keluhan | KosKu",
  description:
    "Verifikasi dan rekap keluhan penyewa sebelum diteruskan ke pengelola.",
};

const DAFTAR_STATUS = Object.keys(LABEL_STATUS_KELUHAN);

export default async function KeluhanAdminPage({ searchParams }) {
  // 1. Proteksi server-side: hanya ADMIN
  await wajibRole(["ADMIN"]);

  // 2. Baca filter ?status= (di Next.js 16 searchParams wajib di-await); nilai asing -> DIAJUKAN
  const query = await searchParams;
  const status = DAFTAR_STATUS.includes(query?.status)
    ? query.status
    : "DIAJUKAN";

  // 3. Ambil keluhan sesuai status, plus hitungan per status untuk badge tab
  const [daftarKeluhan, hitungan] = await Promise.all([
    prisma.keluhan.findMany({
      where: { status },
      include: {
        sewa: {
          select: {
            penyewa: { select: { nama: true, noHp: true } },
            kamar: { select: { nomor: true } },
          },
        },
        ditanganiOleh: { select: { name: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.keluhan.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const jumlah = Object.fromEntries(
    hitungan.map((h) => [h.status, h._count._all]),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Verifikasi & Rekap Keluhan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Periksa keluhan yang masuk. Keluhan valid direkap agar diteruskan ke
          pengelola.
        </p>
      </div>

      {/* Tab filter status */}
      <nav className="flex flex-wrap gap-2">
        {DAFTAR_STATUS.map((s) => (
          <Link
            key={s}
            href={`/admin/keluhan?status=${s}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              s === status
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {LABEL_STATUS_KELUHAN[s]} ({jumlah[s] ?? 0})
          </Link>
        ))}
      </nav>

      {daftarKeluhan.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          Tidak ada keluhan berstatus {LABEL_STATUS_KELUHAN[status]}.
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
                  {k.sewa.kamar.nomor} · {k.sewa.penyewa.nama}
                </p>
                <span className="text-xs text-slate-500">
                  {k.createdAt.toLocaleDateString("id-ID")}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-700">{k.isi}</p>

              {k.periodeRekap && (
                <p className="mt-2 text-xs text-slate-500">
                  Periode rekap: {k.periodeRekap}
                </p>
              )}
              {k.catatanPerbaikan && (
                <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                  Catatan: {k.catatanPerbaikan}
                </p>
              )}
              {k.ditanganiOleh && (
                <p className="mt-1 text-xs text-slate-500">
                  Ditangani oleh: {k.ditanganiOleh.name}
                </p>
              )}

              {/* Aksi admin hanya relevan untuk keluhan yang masih DIAJUKAN */}
              {k.status === "DIAJUKAN" && <AksiKeluhanAdmin id={k.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

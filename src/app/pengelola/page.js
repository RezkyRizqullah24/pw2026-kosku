/**
 * src/app/pengelola/page.js
 * Dashboard Server Component pengelola: menangani keluhan yang sudah direkap admin (Fitur 5).
 */

import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import {
  LABEL_KATEGORI_KELUHAN,
  LABEL_STATUS_KELUHAN,
} from "@/lib/keluhan-helper";
import AksiKeluhanPengelola from "@/components/keluhan/AksiKeluhanPengelola";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Penanganan Keluhan | KosKu",
  description:
    "Proses keluhan terekap sampai selesai beserta catatan perbaikan.",
};

// Pengelola hanya boleh melihat keluhan yang sudah direkap admin
const STATUS_PENGELOLA = ["TEREKAP", "DIPROSES", "SELESAI"];

const WARNA_STATUS = {
  TEREKAP: "bg-blue-100 text-blue-800",
  DIPROSES: "bg-indigo-100 text-indigo-800",
  SELESAI: "bg-emerald-100 text-emerald-800",
};

export default async function PengelolaPage({ searchParams }) {
  // 1. Proteksi server-side: hanya PENGELOLA
  await wajibRole(["PENGELOLA"]);

  // 2. Baca filter dari URL; status di luar jatah pengelola diabaikan (tampil semua jatahnya)
  const query = await searchParams;
  const status = STATUS_PENGELOLA.includes(query?.status) ? query.status : "";
  const kamar = (query?.kamar || "").trim();

  // 3. Ambil keluhan sesuai filter; yang perlu ditangani (TEREKAP) tampil paling atas
  const daftarKeluhan = await prisma.keluhan.findMany({
    where: {
      status: status ? status : { in: STATUS_PENGELOLA },
      ...(kamar
        ? {
            sewa: {
              kamar: { nomor: { contains: kamar, mode: "insensitive" } },
            },
          }
        : {}),
    },
    include: {
      sewa: {
        select: {
          penyewa: { select: { nama: true, noHp: true } },
          kamar: { select: { nomor: true } },
        },
      },
      ditanganiOleh: { select: { name: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Penanganan Keluhan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tangani keluhan yang sudah direkap admin, dari diproses sampai
          selesai.
        </p>
      </div>

      {/* Filter: form GET biasa, tanpa JavaScript */}
      <form method="GET" className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="status"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Semua</option>
            {STATUS_PENGELOLA.map((s) => (
              <option key={s} value={s}>
                {LABEL_STATUS_KELUHAN[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="kamar"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Nomor kamar
          </label>
          <input
            id="kamar"
            name="kamar"
            defaultValue={kamar}
            placeholder="mis. A-101"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
        >
          Terapkan
        </button>
      </form>

      {daftarKeluhan.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          Tidak ada keluhan yang cocok dengan filter.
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
                Pelapor: {k.sewa.penyewa.nama} ({k.sewa.penyewa.noHp})
                {k.periodeRekap ? ` · Rekap ${k.periodeRekap}` : ""}
              </p>

              {k.catatanPerbaikan && (
                <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                  Catatan perbaikan: {k.catatanPerbaikan}
                </p>
              )}
              {k.ditanganiOleh && (
                <p className="mt-1 text-xs text-slate-500">
                  Ditangani oleh: {k.ditanganiOleh.name}
                </p>
              )}

              {k.status !== "SELESAI" && (
                <AksiKeluhanPengelola id={k.id} status={k.status} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

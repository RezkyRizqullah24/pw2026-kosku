// src/app/admin/tagihan/page.js
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { sinkronTagihan } from "@/lib/tagihan";
import {
  formatRupiah,
  formatTanggal,
  LABEL_STATUS,
  WARNA_STATUS,
} from "@/lib/tagihan-helper";

export const metadata = { title: "Tagihan | KosKu Admin" };

const PER_HALAMAN = 10;

export default async function AdminTagihanPage({ searchParams }) {
  await wajibRole(["ADMIN"]);

  // Pastikan tagihan bulanan terbit & status TERLAMBAT terbaru
  await sinkronTagihan();

  const sp = await searchParams;
  const cari = (sp.cari || "").trim();
  const status = Object.keys(LABEL_STATUS).includes(sp.status) ? sp.status : "";
  const halaman = Math.max(1, Number(sp.hal) || 1);

  const where = {
    ...(status ? { status } : {}),
    ...(cari
      ? {
          OR: [
            { periode: { contains: cari, mode: "insensitive" } },
            {
              sewa: {
                penyewa: { nama: { contains: cari, mode: "insensitive" } },
              },
            },
            {
              sewa: {
                kamar: { nomor: { contains: cari, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };

  const [total, daftar, tunggakan] = await Promise.all([
    prisma.tagihan.count({ where }),
    prisma.tagihan.findMany({
      where,
      include: { sewa: { include: { penyewa: true, kamar: true } } },
      orderBy: [{ jatuhTempo: "desc" }, { id: "desc" }],
      skip: (halaman - 1) * PER_HALAMAN,
      take: PER_HALAMAN,
    }),
    prisma.tagihan.aggregate({
      where: { status: { in: ["BELUM_BAYAR", "TERLAMBAT"] } },
      _sum: { jumlah: true },
      _count: true,
    }),
  ]);

  const totalHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));

  const urlHalaman = (h) => {
    const q = new URLSearchParams();
    if (cari) q.set("cari", cari);
    if (status) q.set("status", status);
    q.set("hal", String(h));
    return `/admin/tagihan?${q.toString()}`;
  };

  // Tautan unduh PDF mengikuti filter yang sedang aktif
  const urlPdf = `/api/tagihan/laporan?${new URLSearchParams({
    ...(cari ? { cari } : {}),
    ...(status ? { status } : {}),
  }).toString()}`;

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Tagihan</h1>
        <div className="flex flex-wrap gap-2">
          <a
            href={urlPdf}
            className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            Unduh PDF
          </a>
          <Link
            href="/admin/pembayaran"
            className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
          >
            Verifikasi Pembayaran
          </Link>
        </div>
      </div>

      <div className="mb-4 rounded-lg border bg-red-50 p-4 text-sm">
        <span className="text-gray-700">
          Total tunggakan (belum bayar + terlambat):{" "}
        </span>
        <span className="font-semibold text-red-700">
          {formatRupiah(tunggakan._sum.jumlah || 0)}
        </span>
        <span className="text-gray-600"> dari {tunggakan._count} tagihan</span>
      </div>

      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <input
          type="text"
          name="cari"
          defaultValue={cari}
          placeholder="Cari nama penyewa, kamar, atau periode"
          className="min-w-0 flex-1 rounded border p-2 text-sm"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded border p-2 text-sm"
        >
          <option value="">Semua status</option>
          {Object.entries(LABEL_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Cari
        </button>
      </form>

      {daftar.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-gray-500">
          Tidak ada tagihan yang cocok.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="p-3">Penyewa</th>
                <th className="p-3">Kamar</th>
                <th className="p-3">Periode</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Jatuh Tempo</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3">{t.sewa.penyewa.nama}</td>
                  <td className="p-3">{t.sewa.kamar.nomor}</td>
                  <td className="p-3">{t.periode}</td>
                  <td className="p-3">{t.jenisTagihan}</td>
                  <td className="p-3">{formatRupiah(t.jumlah)}</td>
                  <td className="p-3">{formatTanggal(t.jatuhTempo)}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${WARNA_STATUS[t.status]}`}
                    >
                      {LABEL_STATUS[t.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-gray-600">
          Halaman {halaman} dari {totalHalaman} ({total} tagihan)
        </span>
        <div className="flex gap-2">
          {halaman > 1 && (
            <Link
              href={urlHalaman(halaman - 1)}
              className="rounded border px-3 py-1 hover:bg-gray-50"
            >
              &larr; Sebelumnya
            </Link>
          )}
          {halaman < totalHalaman && (
            <Link
              href={urlHalaman(halaman + 1)}
              className="rounded border px-3 py-1 hover:bg-gray-50"
            >
              Berikutnya &rarr;
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

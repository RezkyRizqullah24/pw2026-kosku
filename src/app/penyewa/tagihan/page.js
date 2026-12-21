// src/app/penyewa/tagihan/page.js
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

export const metadata = { title: "Tagihan Saya | KosKu" };

export default async function TagihanPenyewaPage() {
  const session = await wajibRole(["PENYEWA"]);

  // Pastikan tagihan bulanan terbit & status TERLAMBAT terbaru
  await sinkronTagihan();

  const daftar = await prisma.tagihan.findMany({
    where: { sewa: { penyewa: { userId: session.user.id } } },
    include: { sewa: { include: { kamar: true } } },
    orderBy: { jatuhTempo: "desc" },
  });

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <h1 className="mb-1 text-2xl font-bold">Tagihan Saya</h1>
      <p className="mb-6 text-sm text-gray-600">
        Daftar tagihan sewa kamar. Tagihan bulanan jatuh tempo 2 hari setelah
        terbit.
      </p>

      {daftar.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-gray-500">
          Belum ada tagihan.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="p-3">Periode</th>
                <th className="p-3">Kamar</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Jumlah</th>
                <th className="p-3">Jatuh Tempo</th>
                <th className="p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3">{t.periode}</td>
                  <td className="p-3">{t.sewa.kamar.nomor}</td>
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
                  <td className="p-3">
                    <Link
                      href={`/penyewa/tagihan/${t.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

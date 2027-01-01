// src/app/admin/pembayaran/page.js
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { verifikasiPembayaranAction } from "@/lib/tagihan-server";
import { formatRupiah, formatWaktu } from "@/lib/tagihan-helper";

export const metadata = { title: "Verifikasi Pembayaran | KosKu" };

export default async function VerifikasiPembayaranPage({ searchParams }) {
  await wajibRole(["ADMIN"]);
  const { error, sukses } = await searchParams;

  const daftar = await prisma.pembayaran.findMany({
    where: { statusVerifikasi: "MENUNGGU" },
    include: {
      tagihan: {
        include: { sewa: { include: { penyewa: true, kamar: true } } },
      },
    },
    orderBy: { tglBayar: "asc" },
  });

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <h1 className="mb-1 text-2xl font-bold">Verifikasi Pembayaran</h1>
      <p className="mb-6 text-sm text-gray-600">
        Periksa bukti transfer penyewa, lalu tandai Valid atau Tolak.
      </p>

      {sukses && (
        <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {sukses}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {daftar.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-gray-500">
          Tidak ada pembayaran yang menunggu verifikasi.
        </div>
      ) : (
        <ul className="space-y-4">
          {daftar.map((p) => {
            const t = p.tagihan;
            return (
              <li key={p.id} className="rounded-lg border p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <a href={p.buktiTransfer} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.buktiTransfer}
                        alt="Bukti transfer"
                        className="max-h-64 w-full rounded border object-contain"
                      />
                    </a>
                    <a
                      href={p.buktiTransfer}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-sm text-blue-600 hover:underline"
                    >
                      Buka ukuran penuh
                    </a>
                  </div>

                  <div className="text-sm">
                    <dl className="mb-3 grid grid-cols-2 gap-2">
                      <dt className="text-gray-600">Penyewa</dt>
                      <dd>{t.sewa.penyewa.nama}</dd>
                      <dt className="text-gray-600">Kamar</dt>
                      <dd>{t.sewa.kamar.nomor}</dd>
                      <dt className="text-gray-600">Periode</dt>
                      <dd>
                        {t.periode} ({t.jenisTagihan})
                      </dd>
                      <dt className="text-gray-600">Jumlah</dt>
                      <dd className="font-semibold">
                        {formatRupiah(t.jumlah)}
                      </dd>
                      <dt className="text-gray-600">Diunggah</dt>
                      <dd>{formatWaktu(p.tglBayar)}</dd>
                    </dl>

                    <form
                      action={verifikasiPembayaranAction}
                      className="space-y-2"
                    >
                      <input type="hidden" name="pembayaranId" value={p.id} />
                      <textarea
                        name="catatan"
                        rows={2}
                        placeholder="Alasan penolakan (wajib jika ditolak)"
                        className="w-full rounded border p-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          name="aksi"
                          value="VALID"
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                        >
                          Valid
                        </button>
                        <button
                          type="submit"
                          name="aksi"
                          value="DITOLAK"
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                        >
                          Tolak
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

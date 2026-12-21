// src/app/penyewa/tagihan/[id]/page.js
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { uploadBuktiAction } from "@/lib/tagihan-server";
import {
  formatRupiah,
  formatTanggal,
  formatWaktu,
  bisaUploadBukti,
  LABEL_STATUS,
  WARNA_STATUS,
  LABEL_VERIFIKASI,
} from "@/lib/tagihan-helper";

export const metadata = { title: "Detail Tagihan | KosKu" };

export default async function DetailTagihanPage({ params, searchParams }) {
  const session = await wajibRole(["PENYEWA"]);
  const { id } = await params;
  const { error, sukses } = await searchParams;

  const tagihanId = Number(id);
  if (!Number.isInteger(tagihanId)) notFound();

  const tagihan = await prisma.tagihan.findFirst({
    where: { id: tagihanId, sewa: { penyewa: { userId: session.user.id } } },
    include: {
      sewa: { include: { kamar: true } },
      pembayaran: { orderBy: { tglBayar: "desc" } },
    },
  });
  if (!tagihan) notFound();

  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-6">
      <Link
        href="/penyewa/tagihan"
        className="text-sm text-blue-600 hover:underline"
      >
        &larr; Kembali ke daftar tagihan
      </Link>

      <h1 className="mt-3 mb-4 text-2xl font-bold">
        Tagihan {tagihan.periode}
      </h1>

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

      <dl className="mb-6 grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm">
        <dt className="text-gray-600">Kamar</dt>
        <dd>{tagihan.sewa.kamar.nomor}</dd>
        <dt className="text-gray-600">Jenis</dt>
        <dd>{tagihan.jenisTagihan}</dd>
        <dt className="text-gray-600">Jumlah</dt>
        <dd className="font-semibold">{formatRupiah(tagihan.jumlah)}</dd>
        <dt className="text-gray-600">Jatuh tempo</dt>
        <dd>{formatTanggal(tagihan.jatuhTempo)}</dd>
        <dt className="text-gray-600">Status</dt>
        <dd>
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${WARNA_STATUS[tagihan.status]}`}
          >
            {LABEL_STATUS[tagihan.status]}
          </span>
        </dd>
      </dl>

      {bisaUploadBukti(tagihan.status) ? (
        <form action={uploadBuktiAction} className="mb-8 rounded-lg border p-4">
          <h2 className="mb-2 font-semibold">Unggah Bukti Transfer</h2>
          {tagihan.status === "TERLAMBAT" && (
            <p className="mb-2 text-sm text-red-700">
              Tagihan terlambat (tanpa denda). Kamu tetap bisa mengunggah bukti
              bayar.
            </p>
          )}
          <input type="hidden" name="tagihanId" value={tagihan.id} />
          <input
            type="file"
            name="bukti"
            accept="image/jpeg,image/png,image/webp"
            required
            className="mb-2 block w-full text-sm"
          />
          <p className="mb-3 text-xs text-gray-500">
            Format JPG/PNG/WEBP, maksimal 2 MB.
          </p>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Kirim Bukti
          </button>
        </form>
      ) : (
        <p className="mb-8 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          {tagihan.status === "LUNAS"
            ? "Tagihan ini sudah lunas."
            : "Bukti transfer sedang diverifikasi Admin."}
        </p>
      )}

      <h2 className="mb-2 font-semibold">Riwayat Pembayaran</h2>
      {tagihan.pembayaran.length === 0 ? (
        <p className="text-sm text-gray-500">Belum ada pembayaran.</p>
      ) : (
        <ul className="space-y-2">
          {tagihan.pembayaran.map((p) => (
            <li key={p.id} className="rounded-lg border p-3 text-sm">
              <div className="flex justify-between">
                <span>{formatWaktu(p.tglBayar)}</span>
                <span className="font-medium">
                  {LABEL_VERIFIKASI[p.statusVerifikasi]}
                </span>
              </div>
              {p.catatanTolak && (
                <p className="mt-1 text-red-700">
                  Alasan ditolak: {p.catatanTolak}
                </p>
              )}
              <a
                href={p.buktiTransfer}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-blue-600 hover:underline"
              >
                Lihat bukti
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

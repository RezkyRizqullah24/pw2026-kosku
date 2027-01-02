/**
 * src/app/penyewa/checkout/page.js
 * Penyewa mengajukan check-out dan melihat estimasi pengembalian deposit (Fitur 5).
 */

import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { formatRupiah, formatTanggal } from "@/lib/tagihan-helper";
import { hariIniJakarta, hitungDeposit } from "@/lib/checkout-helper";
import { ajukanCheckoutAction } from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Check-out | KosKu",
  description: "Ajukan berhenti sewa dan lihat perkiraan pengembalian deposit.",
};

export default async function CheckoutPenyewaPage({ searchParams }) {
  const session = await wajibRole(["PENYEWA"]);
  const query = await searchParams;

  const sewa = await prisma.sewa.findFirst({
    where: { status: { in: ["AKTIF", "SELESAI"] }, penyewa: { userId: session.user.id } },
    orderBy: { createdAt: "desc" },
    include: {
      kamar: { select: { nomor: true, nominalDeposit: true } },
      tagihan: { select: { jumlah: true, status: true } },
    },
  });

  // Estimasi tanpa potongan kerusakan (baru diketahui admin saat memeriksa kamar)
  const estimasi = sewa
    ? hitungDeposit({
        nominalDeposit: sewa.kamar.nominalDeposit,
        tagihan: sewa.tagihan,
      })
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Check-out</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ajukan berhenti sewa dan pantau pengembalian depositmu.
        </p>
      </div>

      {query?.sukses && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{query.sukses}</p>
      )}
      {query?.error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{query.error}</p>
      )}

      {!sewa ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          Kamu belum memiliki sewa aktif.
        </p>
      ) : (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">Kamar {sewa.kamar.nomor}</h2>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-slate-500">Deposit</dt>
            <dd className="text-right font-medium">{formatRupiah(estimasi.nominalDeposit)}</dd>
            <dt className="text-slate-500">Tunggakan saat ini</dt>
            <dd className="text-right font-medium">{formatRupiah(estimasi.potonganTunggakan)}</dd>
          </dl>

          {sewa.status === "SELESAI" ? (
            <div className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
              Check-out selesai pada {formatTanggal(sewa.tglKeluar)}. Deposit dikembalikan:{" "}
              <strong>{formatRupiah(sewa.depositKembali ?? 0)}</strong>.
            </div>
          ) : sewa.tglKeluar ? (
            <div className="space-y-2 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              <p>
                Check-out diajukan untuk tanggal <strong>{formatTanggal(sewa.tglKeluar)}</strong>.
                Menunggu admin memeriksa kamar.
              </p>
              <p>
                Perkiraan deposit kembali sebelum potongan kerusakan:{" "}
                <strong>{formatRupiah(estimasi.depositKembali)}</strong>.
              </p>
            </div>
          ) : (
            <form action={ajukanCheckoutAction} className="space-y-3">
              <div>
                <label htmlFor="tglKeluar" className="mb-1 block text-sm font-medium text-slate-700">
                  Tanggal keluar
                </label>
                <input
                  id="tglKeluar"
                  name="tglKeluar"
                  type="date"
                  required
                  min={hariIniJakarta()}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <p className="text-xs text-slate-500">
                Setelah diajukan, tanggal tidak dapat diubah sendiri. Hubungi admin bila perlu.
              </p>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                Ajukan Check-out
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
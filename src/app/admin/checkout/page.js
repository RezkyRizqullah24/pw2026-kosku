/**
 * src/app/admin/checkout/page.js
 * Admin memeriksa kamar, menghitung potongan, dan memfinalisasi check-out (Fitur 5).
 */

import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { formatRupiah, formatTanggal } from "@/lib/tagihan-helper";
import { hitungDeposit } from "@/lib/checkout-helper";
import { finalisasiCheckoutAction } from "@/lib/checkout-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Check-out Penyewa | KosKu",
  description: "Periksa kamar, hitung potongan, dan kembalikan deposit penyewa.",
};

export default async function CheckoutAdminPage({ searchParams }) {
  await wajibRole(["ADMIN"]);
  const query = await searchParams;

  const [menunggu, selesai] = await Promise.all([
    prisma.sewa.findMany({
      where: { status: "AKTIF", tglKeluar: { not: null } },
      include: {
        penyewa: { select: { nama: true, noHp: true } },
        kamar: { select: { nomor: true, nominalDeposit: true } },
        tagihan: { select: { jumlah: true, status: true } },
      },
      orderBy: { tglKeluar: "asc" },
    }),
    prisma.sewa.findMany({
      where: { status: "SELESAI", tglKeluar: { not: null } },
      include: {
        penyewa: { select: { nama: true } },
        kamar: { select: { nomor: true } },
      },
      orderBy: { tglKeluar: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Check-out & Deposit</h1>
        <p className="mt-1 text-sm text-slate-600">
          Terima kunci, bandingkan kondisi kamar dengan berita acara awal, lalu hitung deposit.
        </p>
      </div>

      {query?.sukses && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{query.sukses}</p>
      )}
      {query?.error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{query.error}</p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Menunggu check-out ({menunggu.length})</h2>

        {menunggu.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            Tidak ada pengajuan check-out.
          </p>
        ) : (
          <ul className="space-y-4">
            {menunggu.map((s) => {
              const r = hitungDeposit({
                nominalDeposit: s.kamar.nominalDeposit,
                tagihan: s.tagihan,
              });
              return (
                <li key={s.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">
                      Kamar {s.kamar.nomor} · {s.penyewa.nama} ({s.penyewa.noHp})
                    </p>
                    <span className="text-xs text-slate-500">
                      Keluar {formatTanggal(s.tglKeluar)}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    <p className="font-medium">Berita acara serah terima awal</p>
                    <p className="mt-1 whitespace-pre-line">
                      {s.beritaAcara || "Belum ada berita acara tercatat."}
                    </p>
                    <p className="mt-1">Jumlah kunci diserahkan: {s.jumlahKunci ?? "-"}</p>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-sm sm:max-w-md">
                    <dt className="text-slate-500">Deposit</dt>
                    <dd className="text-right">{formatRupiah(r.nominalDeposit)}</dd>
                    <dt className="text-slate-500">Tunggakan</dt>
                    <dd className="text-right">{formatRupiah(r.potonganTunggakan)}</dd>
                  </dl>

                  {r.adaMenungguVerifikasi && (
                    <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                      Ada bukti pembayaran yang belum diverifikasi. Verifikasi dulu di menu
                      Pembayaran sebelum memfinalisasi.
                    </p>
                  )}

                  <form
                    action={finalisasiCheckoutAction}
                    className="space-y-3 border-t border-slate-100 pt-3"
                  >
                    <input type="hidden" name="sewaId" value={s.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Potongan kerusakan inventaris (Rp)
                      </label>
                      <input
                        name="potonganKerusakan"
                        type="number"
                        min="0"
                        step="1000"
                        defaultValue="0"
                        className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input name="kunciDiterima" type="checkbox" required />
                      Kunci sudah diterima dan kamar sudah diperiksa
                    </label>
                    <button
                      type="submit"
                      disabled={r.adaMenungguVerifikasi}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Finalisasi Check-out
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Riwayat check-out</h2>
        {selesai.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada check-out yang selesai.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            {selesai.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm">
                <span>
                  Kamar {s.kamar.nomor} · {s.penyewa.nama}
                </span>
                <span className="text-slate-600">
                  {formatTanggal(s.tglKeluar)} · Deposit kembali {formatRupiah(s.depositKembali ?? 0)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
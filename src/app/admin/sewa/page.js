/**
 * src/app/admin/sewa/page.js
 * Halaman Server Component daftar pengajuan, booking, dan kontrak sewa untuk ADMIN.
 * Dilengkapi auto-batal booking kedaluwarsa, kartu ringkasan status, filter status,
 * pencarian server-side (nama, no HP, kamar, no kontrak), dan pagination.
 */

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Search,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import { batalkanBookingKadaluarsa } from "@/lib/sewa-server";
import {
  LABEL_STATUS_SEWA,
  formatRupiah,
  formatTanggalIndo,
} from "@/lib/sewa-helper";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kelola Sewa & Kontrak | KosKu",
  description:
    "Daftar pengajuan sewa, verifikasi booking 1-2 jam, kontrak, dan serah terima kunci kamar.",
};

const PER_HALAMAN = 10;

const OPSI_FILTER_STATUS = [
  { nilai: "SEMUA", label: "Semua" },
  { nilai: "MENGAJUKAN", label: "Menunggu Konfirmasi" },
  { nilai: "DISETUJUI", label: "Disetujui (Booking)" },
  { nilai: "AKTIF", label: "Sewa Aktif" },
  { nilai: "SELESAI", label: "Selesai" },
  { nilai: "DITOLAK", label: "Ditolak" },
  { nilai: "BATAL", label: "Dibatalkan" },
];

const STATUS_VALID = new Set(
  OPSI_FILTER_STATUS.filter((o) => o.nilai !== "SEMUA").map((o) => o.nilai)
);

function buatHref({ q = "", status = "SEMUA", page = 1 }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status && status !== "SEMUA") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/sewa?${query}` : "/admin/sewa";
}

function formatJamWibSingkat(tanggal) {
  if (!tanggal) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(tanggal));
}

export default async function AdminSewaPage({ searchParams }) {
  await wajibRole(["ADMIN"]);

  // Jalankan auto-batal terlebih dulu agar data di tabel selalu akurat
  const jumlahAutoBatal = await batalkanBookingKadaluarsa();

  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q.trim() : "";
  const statusRaw =
    typeof params?.status === "string" ? params.status.trim().toUpperCase() : "";
  const statusFilter = STATUS_VALID.has(statusRaw) ? statusRaw : "SEMUA";

  const pageParam = Number.parseInt(
    typeof params?.page === "string" ? params.page : "1",
    10
  );
  const halamanDiminta =
    Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  const where = {
    ...(statusFilter !== "SEMUA" ? { status: statusFilter } : {}),
    ...(q
      ? {
          OR: [
            { noKontrak: { contains: q, mode: "insensitive" } },
            { penyewa: { nama: { contains: q, mode: "insensitive" } } },
            { penyewa: { noHp: { contains: q, mode: "insensitive" } } },
            { kamar: { nomor: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [grupStatus, total] = await Promise.all([
    prisma.sewa.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.sewa.count({ where }),
  ]);

  const hitungStatus = Object.fromEntries(
    grupStatus.map((item) => [item.status, item._count._all])
  );

  const totalHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const halaman = Math.min(halamanDiminta, totalHalaman);

  const daftarSewa = await prisma.sewa.findMany({
    where,
    include: {
      penyewa: {
        select: { id: true, nama: true, noHp: true, pekerjaan: true },
      },
      kamar: {
        select: { id: true, nomor: true, hargaPerBulan: true, nominalDeposit: true },
      },
      tagihan: {
        where: { jenisTagihan: "AWAL" },
        select: { id: true, status: true, jumlah: true },
      },
    },
    orderBy: { createdAt: "desc" },
    skip: (halaman - 1) * PER_HALAMAN,
    take: PER_HALAMAN,
  });

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Kelola Pengajuan & Kontrak Sewa
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verifikasi pengajuan baru, pantau timer booking 1–2 jam, terbitkan
          kontrak, dan catat serah terima kunci kamar.
        </p>
      </div>

      {/* Notifikasi jika ada booking kedaluwarsa yang baru saja dibatalkan otomatis */}
      {jumlahAutoBatal > 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>{jumlahAutoBatal} booking</strong> baru saja dibatalkan
          otomatis oleh server karena melewati batas waktu pembayaran, dan
          kamarnya telah dikembalikan menjadi <strong>KOSONG</strong>.
        </div>
      ) : null}

      {/* Kartu Ringkasan Status */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          href={buatHref({ status: "MENGAJUKAN" })}
          className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 transition hover:bg-amber-50"
        >
          <p className="text-xs font-medium text-amber-800">
            Menunggu Konfirmasi
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-950">
            {hitungStatus.MENGAJUKAN || 0}
          </p>
        </Link>

        <Link
          href={buatHref({ status: "DISETUJUI" })}
          className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 transition hover:bg-blue-50"
        >
          <p className="text-xs font-medium text-blue-800">
            Disetujui (Booking)
          </p>
          <p className="mt-1 text-2xl font-bold text-blue-950">
            {hitungStatus.DISETUJUI || 0}
          </p>
        </Link>

        <Link
          href={buatHref({ status: "AKTIF" })}
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:bg-emerald-50"
        >
          <p className="text-xs font-medium text-emerald-800">Sewa Aktif</p>
          <p className="mt-1 text-2xl font-bold text-emerald-950">
            {hitungStatus.AKTIF || 0}
          </p>
        </Link>

        <Link
          href={buatHref({ status: "SEMUA" })}
          className="rounded-xl border border-slate-200 bg-white p-4 transition hover:bg-slate-50"
        >
          <p className="text-xs font-medium text-slate-600">
            Selesai / Batal / Ditolak
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {(hitungStatus.SELESAI || 0) +
              (hitungStatus.BATAL || 0) +
              (hitungStatus.DITOLAK || 0)}
          </p>
        </Link>
      </div>

      {/* Filter Status & Form Pencarian */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {OPSI_FILTER_STATUS.map((opsi) => {
            const aktif = statusFilter === opsi.nilai;
            return (
              <Link
                key={opsi.nilai}
                href={buatHref({ q, status: opsi.nilai, page: 1 })}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  aktif
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {opsi.label}
              </Link>
            );
          })}
        </div>

        <form action="/admin/sewa" method="GET" className="flex gap-2">
          {statusFilter !== "SEMUA" ? (
            <input type="hidden" name="status" value={statusFilter} />
          ) : null}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Cari nama penyewa, no HP, nomor kamar, atau nomor kontrak..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Cari
          </button>
          {q || statusFilter !== "SEMUA" ? (
            <Link
              href="/admin/sewa"
              className="inline-flex items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </Link>
          ) : null}
        </form>
      </div>

      {/* Tabel Data Sewa */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {daftarSewa.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="mx-auto h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Tidak ada data sewa yang cocok
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Coba ubah filter status atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Penyewa</th>
                  <th className="px-4 py-3 font-semibold">Kamar & Jadwal</th>
                  <th className="px-4 py-3 font-semibold">Status & Timer</th>
                  <th className="px-4 py-3 font-semibold">Kontrak & Tagihan</th>
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {daftarSewa.map((sewa) => {
                  const infoStatus = LABEL_STATUS_SEWA[sewa.status] || {
                    label: sewa.status,
                    warna: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                  const tagihanAwal = sewa.tagihan[0] || null;

                  return (
                    <tr key={sewa.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-slate-900">
                          {sewa.penyewa.nama}
                        </p>
                        <p className="text-xs text-slate-500">
                          {sewa.penyewa.noHp} · {sewa.penyewa.pekerjaan}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-slate-900">
                          Kamar {sewa.kamar.nomor}
                        </p>
                        <p className="text-xs text-slate-500">
                          Masuk {formatTanggalIndo(sewa.tglMasuk)} ({sewa.durasiBulan}{" "}
                          bln)
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${infoStatus.warna}`}
                        >
                          {infoStatus.label}
                        </span>
                        {sewa.status === "DISETUJUI" && sewa.bookingExpiredAt ? (
                          <p className="mt-1 flex items-center gap-1 text-xs text-amber-700">
                            <Clock className="h-3 w-3 shrink-0" />
                            {tagihanAwal?.status === "LUNAS"
                              ? "Lunas — siap serah terima"
                              : tagihanAwal?.status === "MENUNGGU_VERIFIKASI"
                                ? "Ditahan — tunggu verifikasi"
                                : `Batas: ${formatJamWibSingkat(sewa.bookingExpiredAt)} WIB`}
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs">
                        <p className="font-semibold text-slate-800">
                          {sewa.noKontrak || "Belum ada kontrak"}
                        </p>
                        {tagihanAwal ? (
                          <p className="mt-0.5 text-slate-500">
                            Awal: {formatRupiah(tagihanAwal.jumlah)} (
                            {tagihanAwal.status.replaceAll("_", " ")})
                          </p>
                        ) : (
                          <p className="mt-0.5 text-slate-400">
                            Tagihan awal belum terbit
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right align-top">
                        <Link
                          href={`/admin/sewa/${sewa.id}`}
                          className="inline-flex items-center rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                        >
                          Kelola
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <p>
            Menampilkan <strong>{daftarSewa.length}</strong> dari{" "}
            <strong>{total}</strong> data sewa (halaman {halaman} / {totalHalaman})
          </p>

          <div className="flex items-center gap-2">
            {halaman > 1 ? (
              <Link
                href={buatHref({ q, status: statusFilter, page: halaman - 1 })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </Link>
            ) : (
              <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-slate-400">
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </span>
            )}

            {halaman < totalHalaman ? (
              <Link
                href={buatHref({ q, status: statusFilter, page: halaman + 1 })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-slate-400">
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
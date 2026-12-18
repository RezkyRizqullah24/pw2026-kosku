import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";


export const metadata = {
  title: "Data Penyewa",
  description: "Daftar penyewa Kosku dengan pencarian dan pagination.",
};

const PER_HALAMAN = 10;

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatTanggalLahir(tanggal) {
  if (!tanggal) return "-";
  return FORMAT_TANGGAL.format(new Date(tanggal));
}

function buatHrefHalaman(halaman, q) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (halaman > 1) params.set("page", String(halaman));
  const query = params.toString();
  return query ? `/admin/penyewa?${query}` : "/admin/penyewa";
}

function classBadgeSewa(status) {
  if (status === "AKTIF") return "bg-teal-50 text-teal-700 border-teal-200";
  if (status === "DISETUJUI")
    return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

export default async function AdminPenyewaPage({ searchParams }) {
  await wajibRole(["ADMIN"]);

  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q.trim() : "";
  const pageParam = Number.parseInt(
    typeof params?.page === "string" ? params.page : "1",
    10
  );
  const halamanDiminta =
    Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  const where = q
    ? {
        OR: [
          { nama: { contains: q, mode: "insensitive" } },
          { noHp: { contains: q, mode: "insensitive" } },
          { pekerjaan: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const total = await prisma.penyewa.count({ where });
  const totalHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const halaman = Math.min(halamanDiminta, totalHalaman);

  const daftarPenyewa = await prisma.penyewa.findMany({
    where,
    skip: (halaman - 1) * PER_HALAMAN,
    take: PER_HALAMAN,
    orderBy: { nama: "asc" },
    select: {
      id: true,
      nama: true,
      email: true,
      tanggalLahir: true,
      noHp: true,
      pekerjaan: true,
      sewa: {
        where: {
          status: { in: ["AKTIF", "DISETUJUI", "MENGAJUKAN"] },
        },
        orderBy: { tglMasuk: "desc" },
        take: 1,
        select: {
          status: true,
          kamar: {
            select: { nomor: true },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Panel Admin
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Data Penyewa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Menampilkan {total} penyewa terdaftar
            {q ? ` untuk pencarian "${q}"` : ""}.
          </p>
        </div>

        <form
          action="/admin/penyewa"
          method="GET"
          className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              key={q}
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Cari nama, no. HP, atau pekerjaan"
              aria-label="Cari penyewa"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Cari
            </button>
            {q && (
              <Link
                href="/admin/penyewa"
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Reset
              </Link>
            )}
          </div>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {daftarPenyewa.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Users className="h-6 w-6" />
            </div>
            <h2 className="text-sm font-semibold text-slate-900">
              {q ? "Penyewa tidak ditemukan" : "Belum ada data penyewa"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {q
                ? `Coba kata kunci lain selain "${q}".`
                : "Data bakal otomatis muncul setelah penyewa mengajukan sewa."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Nama</th>
                  <th className="px-5 py-3.5">Tanggal lahir</th>
                  <th className="px-5 py-3.5">No. HP</th>
                  <th className="px-5 py-3.5">Pekerjaan</th>
                  <th className="px-5 py-3.5">Kamar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {daftarPenyewa.map((p) => {
                  const sewa = p.sewa[0];
                  return (
                    <tr
                      key={p.id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{p.nama}</p>
                        <p className="text-xs text-slate-500">{p.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatTanggalLahir(p.tanggalLahir)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{p.noHp}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {p.pekerjaan || "-"}
                      </td>
                      <td className="px-5 py-3.5">
                        {sewa?.kamar ? (
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {sewa.kamar.nomor}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${classBadgeSewa(
                                sewa.status
                              )}`}
                            >
                              {sewa.status}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Belum sewa
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5 sm:flex-row">
          <p className="text-xs text-slate-600">
            Halaman <span className="font-semibold">{halaman}</span> dari{" "}
            <span className="font-semibold">{totalHalaman}</span>
          </p>

          <div className="flex items-center gap-2">
            {halaman > 1 ? (
              <Link
                href={buatHrefHalaman(halaman - 1, q)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </Link>
            ) : (
              <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </span>
            )}

            {halaman < totalHalaman ? (
              <Link
                href={buatHrefHalaman(halaman + 1, q)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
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
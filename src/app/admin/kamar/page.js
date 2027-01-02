import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { wajibRole } from "@/lib/auth-helper";
import FormKamar from "@/components/FormKamar";
import TombolHapus from "@/components/TombolHapus";
import KelolaFasilitas from "@/components/KelolaFasilitas";

export const metadata = { title: "Kamar & Fasilitas" };

const PER_HALAMAN = 5;
const KARTU = "rounded-xl border border-slate-200 bg-white p-5";
const TOMBOL =
  "rounded-lg border border-teal-700 px-3 py-1.5 text-sm font-semibold text-teal-700";
const rupiah = (n) => `Rp ${n.toLocaleString("id-ID")}`;

export default async function AdminKamarPage({ searchParams }) {
  await wajibRole(["ADMIN"]);
  const params = await searchParams;
  const cari = String(params.cari ?? "").trim();
  const ubah = Number(params.ubah) || 0;

  const where = { nomor: { contains: cari, mode: "insensitive" } };
  const total = await prisma.kamar.count({ where });
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const halaman = Math.min(
    Math.max(1, Math.trunc(Number(params.hal)) || 1),
    jumlahHalaman,
  );

  const daftar = await prisma.kamar.findMany({
    where,
    include: { fasilitas: true },
    orderBy: { nomor: "asc" },
    skip: (halaman - 1) * PER_HALAMAN,
    take: PER_HALAMAN,
  });
  const semuaFasilitas = await prisma.fasilitas.findMany({
    orderBy: { nama: "asc" },
  });
  const dipilih =
    ubah > 0 && ubah <= 2147483647
      ? await prisma.kamar.findUnique({
          where: { id: ubah },
          include: { fasilitas: true },
        })
      : null;

  const href = (hal) => `/admin/kamar?${new URLSearchParams({ cari, hal })}`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Kamar & Fasilitas</h1>

      <section className={KARTU}>
        <form className="flex gap-2">
          <input
            name="cari"
            defaultValue={cari}
            placeholder="Cari nomor kamar"
            aria-label="Cari nomor kamar"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button className={TOMBOL}>Cari</button>
        </form>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="text-slate-500">
              <tr>
                {[
                  "Nomor",
                  "Harga / bln",
                  "Deposit",
                  "Fasilitas",
                  "Status",
                  "Aksi",
                ].map((j) => (
                  <th key={j} className="py-2 pr-4 font-medium">
                    {j}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daftar.map((k) => (
                <tr key={k.id} className="border-t border-slate-200">
                  <td className="py-3 pr-4">{k.nomor}</td>
                  <td className="pr-4">{rupiah(k.hargaPerBulan)}</td>
                  <td className="pr-4">{rupiah(k.nominalDeposit)}</td>
                  <td className="pr-4">
                    {k.fasilitas.map((f) => f.nama).join(", ") || "-"}
                  </td>
                  <td className="pr-4">{k.status}</td>
                  <td>
                    <div className="flex items-center gap-2 py-2">
                      <Link
                        href={`/admin/kamar?ubah=${k.id}`}
                        className={TOMBOL}
                      >
                        Ubah
                      </Link>
                      <TombolHapus id={k.id} nomor={k.nomor} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {daftar.length === 0 && (
          <p className="py-6 text-center text-slate-500">
            Kamar tidak ditemukan.
          </p>
        )}

        <div className="mt-4 flex items-center justify-end gap-3 text-sm">
          {halaman > 1 && (
            <Link href={href(halaman - 1)} className={TOMBOL}>
              Sebelumnya
            </Link>
          )}
          <span>
            Halaman {halaman} dari {jumlahHalaman}
          </span>
          {halaman < jumlahHalaman && (
            <Link href={href(halaman + 1)} className={TOMBOL}>
              Berikutnya
            </Link>
          )}
        </div>
      </section>

      <section className={KARTU}>
        <FormKamar
          key={dipilih?.id ?? "baru"}
          kamar={dipilih}
          semuaFasilitas={semuaFasilitas}
        />
      </section>

      <section className={KARTU}>
        <KelolaFasilitas daftar={semuaFasilitas} />
      </section>
    </div>
  );
}

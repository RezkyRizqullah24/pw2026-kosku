import Cuaca from "./Cuaca";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { prisma } from "@/lib/prisma";
import { getSessionServer } from "@/lib/auth-helper";

export const metadata = {
  title: "Detail Kamar | KosKu",
  description: "Harga, deposit, dan fasilitas kamar kos.",
};

const rupiah = (n) => `Rp ${n.toLocaleString("id-ID")}`;
const TOMBOL =
  "mt-5 block rounded-lg bg-teal-700 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800";

export default async function DetailKamarPage({ params }) {
  const id = Number((await params).id);
  // ID harus angka bulat dalam batas database
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();

  const kamar = await prisma.kamar.findUnique({
    where: { id },
    include: { fasilitas: true },
  });
  if (!kamar) notFound();

  const session = await getSessionServer();
  const role = session?.user?.role;

  const baris = [
    ["Harga per bulan", rupiah(kamar.hargaPerBulan)],
    ["Deposit", rupiah(kamar.nominalDeposit)],
    ["Lantai", kamar.nomor.split("-")[1]?.[0] ?? "-"],
  ];

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-slate-900">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <Link href="/kamar" className="text-sm underline">
          Kembali ke katalog
        </Link>

        <div className="mt-5 grid items-start gap-5 md:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <div className="relative flex h-64 items-end overflow-hidden rounded-xl bg-teal-50 p-4">
              {kamar.fotoUrl ? (
                <img
                  src={kamar.fotoUrl}
                  alt={`Kamar ${kamar.nomor}`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <span className="text-3xl font-bold text-teal-800">
                  {kamar.nomor}
                </span>
              )}
            </div>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-bold">Fasilitas</h2>
              <div className="mt-2 flex flex-wrap gap-1">
                {kamar.fasilitas.map((f) => (
                  <span
                    key={f.id}
                    className="rounded-full bg-slate-100 px-2 py-0.5 text-xs"
                  >
                    {f.nama}
                  </span>
                ))}
              </div>
            </section>

            <Cuaca />
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Kamar {kamar.nomor}</h1>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">
                {kamar.status}
              </span>
            </div>
            <dl className="mt-4 divide-y divide-slate-200 text-sm">
              {baris.map(([label, nilai]) => (
                <div key={label} className="flex justify-between py-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="font-bold">{nilai}</dd>
                </div>
              ))}
            </dl>

            {kamar.status !== "KOSONG" ? (
              <p className="mt-5 text-center text-sm text-slate-500">
                Kamar ini belum bisa diajukan.
              </p>
            ) : !session ? (
              <Link href="/login" className={TOMBOL}>
                Masuk untuk ajukan sewa
              </Link>
            ) : role === "PENYEWA" ? (
              <Link
                href={`/penyewa/ajukan?kamarId=${kamar.id}`}
                className={TOMBOL}
              >
                Ajukan sewa
              </Link>
            ) : null}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

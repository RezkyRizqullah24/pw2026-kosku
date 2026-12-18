import Link from "next/link";
import { ArrowRight, BedDouble, MessageSquareWarning, Receipt } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const POIN_UTAMA = [
  {
    judul: "Pilih kamar kosong",
    isi: "Cek harga, fasilitas, dan status ketersediaan kamar langsung dari katalog.",
    icon: BedDouble,
  },
  {
    judul: "Tagihan bulanan rapi",
    isi: "Unggah bukti transfer dan pantau status pembayaran tanpa perlu chat bolak-balik.",
    icon: Receipt,
  },
  {
    judul: "Keluhan terpantau",
    isi: "Kirim laporan kerusakan lengkap dengan foto, lalu pantau progres penanganannya.",
    icon: MessageSquareWarning,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
        <section className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Kosku. Manajemen kos
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Cari kamar, urus sewa, dan pantau tagihan dari satu akun.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Lihat ketersediaan kamar secara langsung, ajukan sewa tanpa ribet,
            dan pantau progres keluhan selama tinggal di Kosku.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/kamar"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Lihat kamar
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Daftar penyewa
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {POIN_UTAMA.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.judul}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {item.judul}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.isi}
                </p>
              </div>
            );
          })}
        </section>
      </main>

      <Footer />
    </div>
  );
}
import {
  CalendarClock,
  Clock,
  Mail,
  MapPin,
  MessageSquareWarning,
  Phone,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Tentang",
  description: "Informasi singkat, aturan sewa, dan kontak Kosku.",
};

const ATURAN = [
  {
    judul: "Deposit",
    isi: "Dibayar bersama sewa bulan pertama. Dikembalikan saat check-out setelah dipotong kerusakan atau tunggakan.",
    icon: ShieldCheck,
  },
  {
    judul: "Batas booking",
    isi: "Kamar ditahan 1-2 jam setelah pengajuan disetujui. Jika belum dibayar, booking dibatalkan otomatis.",
    icon: Clock,
  },
  {
    judul: "Tagihan bulanan",
    isi: "Jatuh tempo 2 hari. Lewat dari itu status menjadi terlambat, tanpa denda.",
    icon: CalendarClock,
  },
  {
    judul: "Keluhan",
    isi: "Bisa dikirim saat sewa aktif dan tagihan lunas. Admin merekap, lalu Pengelola menangani.",
    icon: MessageSquareWarning,
  },
];

export default function TentangPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        <section className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
            Kosku. Manajemen kos
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Tentang KosKu
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            [Deskripsi singkat kos, lokasi, dan pengelola]. Kosku membantu
            pengajuan sewa, pemantauan tagihan bulanan, serta penanganan keluhan
            dalam satu aplikasi.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-lg font-semibold text-slate-900">
            Aturan singkat
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {ATURAN.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.judul}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.judul}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.isi}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Hubungi kami</h2>
          <div className="mt-4 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>[Nomor telepon]</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>[Email]</span>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>[Alamat]</span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DaftarKamar from "@/components/DaftarKamar";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Daftar Kamar | KosKu",
  description: "Cari kamar kos berdasarkan nomor, status, dan fasilitas.",
};

// Selalu ambil data terbaru dari database
export const dynamic = "force-dynamic";

export default async function KamarPage() {
  const kamar = await prisma.kamar.findMany({
    include: { fasilitas: true },
    orderBy: { nomor: "asc" },
  });

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-slate-900">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-bold">Temukan kamar kos yang pas.</h1>
        <p className="mt-2 text-slate-600">
          Pilih kamar kosong, ajukan sewa, dan bayar langsung dari akun Anda.
        </p>
        <DaftarKamar kamar={kamar} />
      </main>
      <Footer />
    </div>
  );
}

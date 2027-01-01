// src/components/RingkasanAdmin.js
import Link from "next/link";
import { getRingkasanAdmin } from "@/lib/dashboard-admin";
import { formatRupiah } from "@/lib/tagihan-helper";

function Kartu({ judul, nilai, keterangan, warna = "bg-white" }) {
  return (
    <div className={`rounded-lg border p-4 ${warna}`}>
      <p className="text-sm text-gray-600">{judul}</p>
      <p className="mt-1 text-2xl font-bold">{nilai}</p>
      {keterangan && <p className="mt-1 text-xs text-gray-500">{keterangan}</p>}
    </div>
  );
}

export default async function RingkasanAdmin() {
  const r = await getRingkasanAdmin();

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kartu
          judul="Kamar Kosong"
          nilai={r.kamar.KOSONG}
          keterangan={`dari ${r.totalKamar} kamar`}
        />
        <Kartu judul="Kamar Dipesan" nilai={r.kamar.DIPESAN} />
        <Kartu judul="Kamar Terisi" nilai={r.kamar.TERISI} />
        <Kartu judul="Total Penyewa" nilai={r.totalPenyewa} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Kartu
          judul="Total Tunggakan"
          nilai={formatRupiah(r.tunggakanJumlah)}
          keterangan={`${r.tunggakanTagihan} tagihan belum bayar / terlambat`}
          warna="bg-red-50"
        />
        <Kartu
          judul="Keluhan Aktif"
          nilai={r.keluhanAktif}
          warna="bg-yellow-50"
        />
        <Kartu
          judul="Menunggu Verifikasi"
          nilai={r.menungguVerifikasi}
          keterangan="bukti transfer"
          warna="bg-blue-50"
        />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/tagihan"
          className="rounded-lg border px-3 py-2 hover:bg-gray-50"
        >
          Lihat Tagihan
        </Link>
        <Link
          href="/admin/pembayaran"
          className="rounded-lg border px-3 py-2 hover:bg-gray-50"
        >
          Verifikasi Pembayaran
        </Link>
      </div>
    </section>
  );
}

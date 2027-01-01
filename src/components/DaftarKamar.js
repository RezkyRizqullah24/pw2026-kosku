"use client";

import { useState } from "react";
import Link from "next/link";

const WARNA = {
  KOSONG: "bg-emerald-100 text-emerald-800",
  DIPESAN: "bg-amber-100 text-amber-800",
  TERISI: "bg-red-100 text-red-800",
};
const INPUT =
  "mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm";

export default function DaftarKamar({ kamar }) {
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState("");
  const [fasilitas, setFasilitas] = useState("");
  const [maksHarga, setMaksHarga] = useState("");

  // Pilihan fasilitas diambil dari data kamar, tanpa nama yang dobel
  const pilihan = [
    ...new Set(kamar.flatMap((k) => k.fasilitas.map((f) => f.nama))),
  ];

  // Pilihan harga diambil dari harga kamar, diurutkan dari termurah
  const daftarHarga = [...new Set(kamar.map((k) => k.hargaPerBulan))].sort(
    (a, b) => a - b,
  );

  const hasil = kamar.filter(
    (k) =>
      k.nomor.toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!status || k.status === status) &&
      (!maksHarga || k.hargaPerBulan <= Number(maksHarga)) &&
      (!fasilitas || k.fasilitas.some((f) => f.nama === fasilitas)),
  );

  return (
    <>
      <div className="mt-6 grid gap-3 text-xs text-slate-600 sm:grid-cols-[1fr_auto_auto_auto]">
        <label>
          Cari nomor kamar
          <input
            className={INPUT}
            placeholder="mis. A-102"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            className={INPUT}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Semua</option>
            {Object.keys(WARNA).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Fasilitas
          <select
            className={INPUT}
            value={fasilitas}
            onChange={(e) => setFasilitas(e.target.value)}
          >
            <option value="">Semua</option>
            {pilihan.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          Harga maksimum
          <select
            className={INPUT}
            value={maksHarga}
            onChange={(e) => setMaksHarga(e.target.value)}
          >
            <option value="">Semua</option>
            {daftarHarga.map((h) => (
              <option key={h} value={h}>
                Rp {h.toLocaleString("id-ID")}
              </option>
            ))}
          </select>
        </label>
      </div>

      {hasil.length === 0 && (
        <p className="mt-10 text-center text-slate-500">
          Kamar tidak ditemukan.
        </p>
      )}

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {hasil.map((k) => (
          <article
            key={k.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white"
          >
            <div className="relative flex h-28 items-end bg-teal-50 p-3">
              {k.fotoUrl && (
                <img
                  src={k.fotoUrl}
                  alt={`Kamar ${k.nomor}`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <h2
                className={`relative text-xl font-bold text-teal-800 ${k.fotoUrl ? "rounded bg-white/90 px-2" : ""}`}
              >
                {k.nomor}
              </h2>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex justify-between text-xs">
                {/* Lantai dibaca dari nomor: A-201 berarti lantai 2 */}
                <span className="text-slate-500">
                  Lantai {k.nomor.split("-")[1]?.[0] ?? "-"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-semibold ${WARNA[k.status]}`}
                >
                  {k.status}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {k.fasilitas.map((f) => (
                  <span
                    key={f.id}
                    className="rounded-full bg-slate-100 px-2 py-0.5 text-xs"
                  >
                    {f.nama}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">
                  Rp {k.hargaPerBulan.toLocaleString("id-ID")} / bln
                </p>
                <Link
                  href={`/kamar/${k.id}`}
                  className="rounded-lg border border-teal-700 px-3 py-1.5 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                >
                  Detail
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

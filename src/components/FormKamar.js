"use client";

import { useActionState } from "react";
import Link from "next/link";
import { simpanKamar } from "@/app/admin/kamar/actions";

const KOLOM = [
  ["nomor", "Nomor kamar", "text"],
  ["hargaPerBulan", "Harga per bulan", "number"],
  ["nominalDeposit", "Nominal deposit", "number"],
];

export default function FormKamar({ kamar, semuaFasilitas }) {
  const [state, action, proses] = useActionState(simpanKamar, {});
  // Kalau gagal, isian terakhir ditampilkan lagi
  const awal = state.nilai ?? kamar ?? {};
  const terpilih =
    state.nilai?.fasilitas ?? kamar?.fasilitas.map((f) => f.id) ?? [];

  // Tolak lebih awal supaya file besar tidak sampai dikirim ke server
  function cekUkuran(e) {
    if (e.target.files[0]?.size > 2 * 1024 * 1024) {
      window.alert("Ukuran foto maksimal 2 MB");
      e.target.value = "";
    }
  }

  return (
    <form action={action} className="space-y-4 text-sm">
      <h2 className="font-bold">
        {kamar ? `Ubah kamar ${kamar.nomor}` : "Tambah kamar"}
      </h2>
      <input type="hidden" name="id" value={kamar?.id ?? 0} />

      <div className="grid gap-3 md:grid-cols-3">
        {KOLOM.map(([nama, label, tipe]) => (
          <label key={nama}>
            {label}
            <input
              name={nama}
              type={tipe}
              required
              defaultValue={awal[nama]}
              className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </label>
        ))}
      </div>

      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 text-slate-500">Fasilitas</legend>
        {semuaFasilitas.map((f) => (
          <label key={f.id} className="flex items-center gap-1">
            <input
              type="checkbox"
              name="fasilitas"
              value={f.id}
              defaultChecked={terpilih.includes(f.id)}
            />
            {f.nama}
          </label>
        ))}
      </fieldset>

      <label className="block">
        Foto kamar (JPG, PNG, atau WEBP, maks. 2 MB)
        <input
          type="file"
          name="foto"
          accept="image/jpeg,image/png,image/webp"
          onChange={cekUkuran}
          className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2"
        />
        {kamar?.fotoUrl && (
          <span className="text-slate-500">
            Kosongkan jika foto tidak diganti.
          </span>
        )}
      </label>

      {state.pesan && <p className="text-red-700">{state.pesan}</p>}

      <div className="flex items-center gap-3">
        <button
          disabled={proses}
          className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {proses ? "Menyimpan..." : "Simpan kamar"}
        </button>
        {kamar && (
          <Link href="/admin/kamar" className="underline">
            Batal
          </Link>
        )}
      </div>
    </form>
  );
}

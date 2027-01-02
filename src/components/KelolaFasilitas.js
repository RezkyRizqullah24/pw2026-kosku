"use client";

import { useActionState } from "react";
import { kelolaFasilitas } from "@/app/admin/kamar/fasilitas-actions";

const INPUT = "w-full rounded-lg border border-slate-200 px-3 py-1.5";

function Baris({ fasilitas }) {
  const [state, action, proses] = useActionState(kelolaFasilitas, {});

  function konfirmasi(e) {
    if (
      !window.confirm(
        `Yakin hapus fasilitas ${fasilitas?.nama}? Fasilitas ini juga hilang dari semua kamar.`,
      )
    ) {
      e.preventDefault();
    }
  }

  return (
    <form action={action}>
      <input type="hidden" name="id" value={fasilitas?.id ?? 0} />
      <div className="flex gap-2">
        <input
          name="nama"
          required
          key={fasilitas?.nama}
          defaultValue={fasilitas?.nama}
          placeholder="Nama fasilitas baru"
          aria-label="Nama fasilitas"
          className={INPUT}
        />
        <button
          disabled={proses}
          className="rounded-lg border border-teal-700 px-3 font-semibold text-teal-700"
        >
          {fasilitas ? "Simpan" : "Tambah"}
        </button>
        {fasilitas && (
          <button
            name="aksi"
            value="hapus"
            disabled={proses}
            onClick={konfirmasi}
            className="rounded-lg border border-red-700 px-3 font-semibold text-red-700"
          >
            Hapus
          </button>
        )}
      </div>
      {state.pesan && <p className="mt-1 text-red-700">{state.pesan}</p>}
    </form>
  );
}

export default function KelolaFasilitas({ daftar }) {
  return (
    <div className="space-y-2 text-sm">
      <h2 className="font-bold">Fasilitas</h2>
      {daftar.map((f) => (
        <Baris key={f.id} fasilitas={f} />
      ))}
      <Baris />
    </div>
  );
}

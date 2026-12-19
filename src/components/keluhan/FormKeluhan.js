"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FormKeluhan({ opsiKategori, nomorKamar }) {
  const router = useRouter();
  const [kategori, setKategori] = useState(opsiKategori[0].nilai);
  const [isi, setIsi] = useState("");
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState(null);
  const [mengirim, setMengirim] = useState(false);

  async function kirim(event) {
    event.preventDefault();
    setMengirim(true);
    setErrors({});
    setPesan(null);

    try {
      const res = await fetch("/api/keluhan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kategori, isi }),
      });
      const hasil = await res.json();

      if (!res.ok) {
        setErrors(hasil.errors ?? {});
        setPesan({
          jenis: "error",
          teks: hasil.error ?? "Gagal mengirim keluhan.",
        });
        return;
      }

      setIsi("");
      setPesan({ jenis: "sukses", teks: hasil.message });
      router.refresh(); // muat ulang data Server Component agar riwayat ikut berubah
    } catch {
      setPesan({ jenis: "error", teks: "Tidak dapat terhubung ke server." });
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form
      onSubmit={kirim}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <h2 className="text-lg font-semibold text-slate-900">
        Ajukan Keluhan Baru (Kamar {nomorKamar})
      </h2>

      <div>
        <label
          htmlFor="kategori"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Kategori
        </label>
        <select
          id="kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          {opsiKategori.map((o) => (
            <option key={o.nilai} value={o.nilai}>
              {o.label}
            </option>
          ))}
        </select>
        {errors.kategori && (
          <p className="mt-1 text-xs text-red-600">{errors.kategori}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="isi"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Isi keluhan
        </label>
        <textarea
          id="isi"
          rows={4}
          value={isi}
          onChange={(e) => setIsi(e.target.value)}
          placeholder="Jelaskan masalahnya sejelas mungkin..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        {errors.isi && (
          <p className="mt-1 text-xs text-red-600">{errors.isi}</p>
        )}
      </div>

      {pesan && (
        <p
          className={`rounded-lg p-3 text-sm ${
            pesan.jenis === "sukses"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {pesan.teks}
        </p>
      )}

      <button
        type="submit"
        disabled={mengirim}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
      >
        {mengirim ? "Mengirim..." : "Kirim Keluhan"}
      </button>
    </form>
  );
}

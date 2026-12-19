"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AksiKeluhanPengelola({ id, status }) {
  const router = useRouter();
  const [catatan, setCatatan] = useState("");
  const [pesanError, setPesanError] = useState(null);
  const [memproses, setMemproses] = useState(false);

  async function ubahStatus(tujuan, isiCatatan) {
    setMemproses(true);
    setPesanError(null);

    try {
      const res = await fetch(`/api/keluhan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: tujuan, catatan: isiCatatan }),
      });
      const hasil = await res.json();

      if (!res.ok) {
        setPesanError(
          hasil.errors?.catatan ?? hasil.error ?? "Gagal mengubah status.",
        );
        return;
      }

      router.refresh();
    } catch {
      setPesanError("Tidak dapat terhubung ke server.");
    } finally {
      setMemproses(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      {status === "TEREKAP" && (
        <button
          onClick={() => ubahStatus("DIPROSES")}
          disabled={memproses}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {memproses ? "Memproses..." : "Mulai Proses"}
        </button>
      )}

      {status === "DIPROSES" && (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Catatan perbaikan (wajib, minimal 5 karakter)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            onClick={() => ubahStatus("SELESAI", catatan)}
            disabled={memproses}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {memproses ? "Memproses..." : "Tandai Selesai"}
          </button>
        </div>
      )}

      {pesanError && <p className="text-xs text-red-600">{pesanError}</p>}
    </div>
  );
}

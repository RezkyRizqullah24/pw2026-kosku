"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AksiKeluhanAdmin({ id }) {
  const router = useRouter();
  const [mauTolak, setMauTolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [pesanError, setPesanError] = useState(null);
  const [memproses, setMemproses] = useState(false);

  async function ubahStatus(status, catatan) {
    setMemproses(true);
    setPesanError(null);

    try {
      const res = await fetch(`/api/keluhan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, catatan }),
      });
      const hasil = await res.json();

      if (!res.ok) {
        setPesanError(
          hasil.errors?.catatan ?? hasil.error ?? "Gagal mengubah status.",
        );
        return;
      }

      router.refresh(); // muat ulang daftar; keluhan ini berpindah tab
    } catch {
      setPesanError("Tidak dapat terhubung ke server.");
    } finally {
      setMemproses(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      {!mauTolak ? (
        <div className="flex gap-2">
          <button
            onClick={() => ubahStatus("TEREKAP")}
            disabled={memproses}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            Rekap
          </button>
          <button
            onClick={() => setMauTolak(true)}
            disabled={memproses}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-60"
          >
            Tolak
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <textarea
            rows={2}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Alasan penolakan (wajib, minimal 5 karakter)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={() => ubahStatus("DITOLAK", alasan)}
              disabled={memproses}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {memproses ? "Memproses..." : "Konfirmasi Tolak"}
            </button>
            <button
              onClick={() => {
                setMauTolak(false);
                setAlasan("");
                setPesanError(null);
              }}
              disabled={memproses}
              className="rounded-lg px-3 py-1.5 text-sm text-slate-600"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {pesanError && <p className="text-xs text-red-600">{pesanError}</p>}
    </div>
  );
}

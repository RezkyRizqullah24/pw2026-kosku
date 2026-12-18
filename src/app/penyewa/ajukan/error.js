"use client";

/**
 * src/app/penyewa/ajukan/error.js
 * Batas penanganan error khusus halaman /penyewa/ajukan agar pengguna
 * tetap mendapat pesan jelas dan tombol coba ulang tanpa layar putih.
 */

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorAjukanSewa({ error, reset }) {
  useEffect(() => {
    console.error("[/penyewa/ajukan]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 text-center">
      <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
      <h2 className="mt-3 text-lg font-semibold text-red-900">
        Gagal memuat halaman pengajuan sewa
      </h2>
      <p className="mt-1 text-sm text-red-700">
        Terjadi gangguan saat membaca data kamar atau riwayat sewa dari database.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
      >
        <RefreshCw className="h-4 w-4" />
        Coba Lagi
      </button>
    </div>
  );
}
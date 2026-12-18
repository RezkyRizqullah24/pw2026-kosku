"use client";

/**
 * src/app/admin/sewa/[id]/error.js
 * Error boundary khusus halaman detail sewa /admin/sewa/[id].
 */

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorDetailSewa({ error, reset }) {
  useEffect(() => {
    console.error("[/admin/sewa/[id]]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-red-50 p-6 text-center">
      <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
      <h2 className="mt-3 text-lg font-semibold text-red-900">
        Gagal memuat detail sewa
      </h2>
      <p className="mt-1 text-sm text-red-700">
        Terjadi gangguan saat membaca detail pengajuan sewa dari database.
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <Link
          href="/admin/sewa"
          className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50"
        >
          Kembali ke Daftar
        </Link>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          <RefreshCw className="h-4 w-4" />
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
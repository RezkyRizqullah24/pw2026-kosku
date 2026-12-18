"use client";

import { AlertTriangle } from "lucide-react";

export default function ErrorAdminPenyewa({ reset }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-base font-semibold text-slate-900">
        Gagal memuat data penyewa
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Koneksi ke database lagi bermasalah. Coba muat ulang halaman.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Coba lagi
      </button>
    </div>
  );
}
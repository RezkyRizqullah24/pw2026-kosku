"use client";

export default function Error({ reset }) {
  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
      <p>Terjadi kesalahan saat memuat halaman keluhan.</p>
      <button
        onClick={reset}
        className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white"
      >
        Coba lagi
      </button>
    </div>
  );
}

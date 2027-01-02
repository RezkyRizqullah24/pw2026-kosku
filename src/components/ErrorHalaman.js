// src/components/ErrorHalaman.js
"use client";

import { useEffect } from "react";

export default function ErrorHalaman({
  error,
  reset,
  judul = "Terjadi kesalahan",
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto max-w-lg p-4 sm:p-6">
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-6 text-center"
      >
        <h2 className="text-lg font-semibold text-red-800">{judul}</h2>
        <p className="mt-2 text-sm text-red-700">
          Data tidak dapat dimuat saat ini. Silakan coba lagi.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}

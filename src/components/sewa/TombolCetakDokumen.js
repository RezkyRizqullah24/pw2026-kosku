"use client";

/**
 * src/components/sewa/TombolCetakDokumen.js
 * Tombol cetak / simpan PDF untuk halaman Kontrak Sewa dan Berita Acara Serah Terima Kunci.
 * Otomatis tersembunyi saat proses cetak melalui class print:hidden.
 */

import { Printer } from "lucide-react";

export default function TombolCetakDokumen({ label = "Cetak / Simpan PDF" }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-700 print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
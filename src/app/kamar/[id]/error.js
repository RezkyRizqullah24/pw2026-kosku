"use client";

import Link from "next/link";

export default function Error({ retry }) {
  return (
    <div className="p-10 text-center">
      <p className="text-slate-700">Detail kamar gagal dimuat.</p>
      <button
        onClick={() => retry()}
        className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
      >
        Coba lagi
      </button>
      <Link href="/kamar" className="mt-3 block text-sm underline">
        Kembali ke katalog
      </Link>
    </div>
  );
}

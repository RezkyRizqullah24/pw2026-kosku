import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-sm font-bold text-slate-900">
            Kosku<span className="text-teal-600">.</span> Manajemen kos
          </p>
          <p className="mt-1 text-xs text-slate-500">
            [Alamat kos] — [Nomor kontak]
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
          <Link href="/" className="hover:text-teal-700">
            Beranda
          </Link>
          <Link href="/kamar" className="hover:text-teal-700">
            Kamar
          </Link>
          <Link href="/tentang" className="hover:text-teal-700">
            Tentang
          </Link>
        </nav>
      </div>
    </footer>
  );
}
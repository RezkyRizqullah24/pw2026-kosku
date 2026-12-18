"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import TombolLogout from "./TombolLogout";

const MENU_PUBLIK = [
  { href: "/", label: "Beranda", exact: true },
  { href: "/kamar", label: "Kamar" },
  { href: "/tentang", label: "Tentang", exact: true },
];

export default function NavbarClient({ user, dashboardHref }) {
  const pathname = usePathname();
  const [terbuka, setTerbuka] = useState(false);

  function aktif(item) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Kosku<span className="text-teal-600">.</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {MENU_PUBLIK.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-sm transition ${
                aktif(item)
                  ? "bg-teal-50 font-semibold text-teal-700"
                  : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                href={dashboardHref}
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Dashboard
              </Link>
              <TombolLogout />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setTerbuka((prev) => !prev)}
          aria-label={terbuka ? "Tutup menu" : "Buka menu"}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          {terbuka ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {terbuka && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navigasi seluler">
            {MENU_PUBLIK.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setTerbuka(false)}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  aktif(item)
                    ? "bg-teal-50 font-semibold text-teal-700"
                    : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setTerbuka(false)}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Dashboard ({user.name})
                </Link>
                <TombolLogout className="w-full justify-center border border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600" />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setTerbuka(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setTerbuka(false)}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-center text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
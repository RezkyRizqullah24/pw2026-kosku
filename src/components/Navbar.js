import { Suspense } from "react";
import Link from "next/link";
import { getHomeByRole, getSessionServer } from "@/lib/auth-helper";
import NavbarClient from "./NavbarClient";

const MENU_PUBLIK = [
  { href: "/", label: "Beranda" },
  { href: "/kamar", label: "Kamar" },
  { href: "/tentang", label: "Tentang" },
];

async function NavbarSession() {
  const session = await getSessionServer();
  const user = session?.user
    ? {
        name: session.user.name || "Pengguna",
        role: session.user.role || "PENYEWA",
      }
    : null;
  const dashboardHref = user ? getHomeByRole(user.role) : "/login";

  return <NavbarClient user={user} dashboardHref={dashboardHref} />;
}

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Kosku<span className="text-teal-600">.</span>
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Navigasi utama"
        >
          {MENU_PUBLIK.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex" aria-hidden="true">
          <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 w-20 animate-pulse rounded-lg bg-slate-200" />
        </div>

        <div
          className="h-9 w-9 animate-pulse rounded-lg border border-slate-200 bg-slate-100 md:hidden"
          aria-hidden="true"
        />
      </div>
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <NavbarSession />
    </Suspense>
  );
}
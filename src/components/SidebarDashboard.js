"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  CreditCard,
  DoorOpen,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  Receipt,
  Users,
  X,
} from "lucide-react";
import TombolLogout from "./TombolLogout";

const ICON_MAP = {
  dashboard: LayoutDashboard,
  kamar: BedDouble,
  penyewa: Users,
  sewa: FileText,
  tagihan: Receipt,
  pembayaran: CreditCard,
  keluhan: MessageSquareWarning,
  checkout: DoorOpen,
};

function IsiSidebar({ roleLabel, menu, user, pathname, onNavigate }) {
  function aktif(item) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-5 py-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Kosku<span className="text-teal-600">.</span>
        </Link>
        <p className="mt-0.5 text-xs font-medium text-teal-700">{roleLabel}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {menu.map((item) => {
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          const isAktif = aktif(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                isAktif
                  ? "bg-teal-50 font-semibold text-teal-700"
                  : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-slate-200 p-4">
        <div className="rounded-lg bg-slate-50 px-3 py-2">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user.name}
          </p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>

        <Link
          href="/kamar"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat katalog kamar
        </Link>

        <TombolLogout className="w-full justify-center border border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600" />
      </div>
    </div>
  );
}

export default function SidebarDashboard({ roleLabel, menu, user, children }) {
  const pathname = usePathname();
  const [terbuka, setTerbuka] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        <IsiSidebar
          roleLabel={roleLabel}
          menu={menu}
          user={user}
          pathname={pathname}
        />
      </aside>

      {terbuka && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup navigasi"
            onClick={() => setTerbuka(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setTerbuka(false)}
              aria-label="Tutup menu sidebar"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
            <IsiSidebar
              roleLabel={roleLabel}
              menu={menu}
              user={user}
              pathname={pathname}
              onNavigate={() => setTerbuka(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setTerbuka(true)}
            aria-label="Buka menu sidebar"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-900">
            Kosku<span className="text-teal-600">.</span>{" "}
            <span className="font-medium text-slate-500">{roleLabel}</span>
          </span>
          <div className="w-8" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
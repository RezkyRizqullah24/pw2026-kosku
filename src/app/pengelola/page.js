import { wajibRole } from "@/lib/auth-helper";

export default async function PengelolaPage() {
  const session = await wajibRole(["PENGELOLA"]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
        Panel Pengelola
      </p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">
        Halo, {session.user?.name}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Proteksi role Pengelola aktif. Daftar keluhan terekap, filter, dan form
        catatan perbaikan akan diisi di Fitur 5.
      </p>
    </div>
  );
}
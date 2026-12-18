import { wajibRole } from "@/lib/auth-helper";


export default async function AdminPage() {
  const session = await wajibRole(["ADMIN"]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
        Ringkasan Operasional
      </p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">
        Halo, {session.user?.name}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Proteksi role Admin aktif. Kartu ringkasan kamar, tunggakan, verifikasi
        pembayaran, dan keluhan akan diisi di Fitur 4.
      </p>
    </div>
  );
}
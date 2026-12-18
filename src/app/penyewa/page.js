import { wajibRole } from "@/lib/auth-helper";

export default async function PenyewaPage() {
  const session = await wajibRole(["PENYEWA"]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
        Area Penyewa
      </p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">
        Halo, {session.user?.name}
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Proteksi role Penyewa aktif. Status sewa, tagihan bulan ini, dan progres
        keluhan akan tampil di halaman ini.
      </p>
    </div>
  );
}
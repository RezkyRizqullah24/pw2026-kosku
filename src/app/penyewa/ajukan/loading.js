/**
 * src/app/penyewa/ajukan/loading.js
 * Tampilan skeleton loading saat halaman /penyewa/ajukan sedang mengambil data dari server.
 */

export default function LoadingAjukanSewa() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-8">
      {/* Skeleton Header */}
      <div className="space-y-2">
        <div className="h-7 w-64 rounded-lg bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200" />
      </div>

      {/* Skeleton Form */}
      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-10 rounded-lg bg-slate-200" />
          <div className="h-10 rounded-lg bg-slate-200" />
          <div className="h-10 rounded-lg bg-slate-200" />
        </div>
        <div className="h-24 rounded-lg bg-slate-100" />
        <div className="flex justify-end">
          <div className="h-10 w-44 rounded-lg bg-slate-200" />
        </div>
      </div>

      {/* Skeleton Daftar Riwayat */}
      <div className="space-y-3">
        <div className="h-5 w-56 rounded bg-slate-200" />
        <div className="h-32 rounded-xl border border-slate-200 bg-white p-5" />
      </div>
    </div>
  );
}
/**
 * src/app/admin/sewa/loading.js
 * Skeleton loading saat daftar pengajuan & kontrak sewa admin sedang dimuat.
 */

export default function LoadingAdminSewa() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-72 rounded-lg bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-200" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-20 rounded-xl bg-slate-200" />
        ))}
      </div>

      <div className="h-28 rounded-xl border border-slate-200 bg-white p-4" />
      <div className="h-64 rounded-xl border border-slate-200 bg-white p-4" />
    </div>
  );
}
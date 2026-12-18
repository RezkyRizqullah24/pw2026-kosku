/**
 * src/app/admin/sewa/[id]/loading.js
 * Skeleton loading saat detail sewa sedang diambil dari server.
 */

export default function LoadingDetailSewa() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-36 rounded bg-slate-200" />
        <div className="h-7 w-72 rounded-lg bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-56 rounded-xl bg-slate-200" />
        <div className="h-56 rounded-xl bg-slate-200" />
      </div>
      <div className="h-44 rounded-xl bg-slate-200" />
    </div>
  );
}
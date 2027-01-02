// src/components/LoadingTabel.js
export default function LoadingTabel() {
  return (
    <main
      className="mx-auto max-w-5xl p-4 sm:p-6"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="mb-4 h-8 w-48 animate-pulse rounded bg-gray-200" />
      <div className="mb-4 h-4 w-72 animate-pulse rounded bg-gray-200" />
      <div className="space-y-2 rounded-lg border p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded bg-gray-100" />
        ))}
      </div>
      <span className="sr-only">Memuat data...</span>
    </main>
  );
}

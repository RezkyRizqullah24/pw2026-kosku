// Server Component: data cuaca diambil di server dari API publik Open-Meteo
const URL_CUACA =
  "https://api.open-meteo.com/v1/forecast?latitude=-6.9175&longitude=107.6191&current=temperature_2m,relative_humidity_2m&timezone=Asia%2FJakarta";

export default async function Cuaca() {
  // Hasilnya disimpan 30 menit supaya tidak meminta terus-menerus
  const res = await fetch(URL_CUACA, { next: { revalidate: 1800 } });
  if (!res.ok) throw new Error("Gagal mengambil data cuaca"); // ditangkap error.js
  const { current } = await res.json();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-bold">Cuaca sekitar kos</h2>
      <p className="mt-2 text-sm">
        Suhu {current.temperature_2m}°C · Kelembapan{" "}
        {current.relative_humidity_2m}%
      </p>
      <p className="mt-1 text-xs text-slate-500">Sumber: Open-Meteo</p>
    </section>
  );
}

"use client";

/**
 * src/components/sewa/PanelAksiAdminSewa.js
 * Panel aksi Admin pada halaman /admin/sewa/[id] untuk menjalankan seluruh
 * transisi status pada PATCH /api/sewa/[id] dan DELETE /api/sewa/[id]:
 * - MENGAJUKAN       : SETUJUI (timer 1-2 jam), TOLAK (wajib alasan), BATAL, atau HAPUS
 * - DISETUJUI        : TERBITKAN_KONTRAK (+ tagihan AWAL), SERAH_TERIMA (jika LUNAS), atau BATAL
 * - DITOLAK / BATAL  : HAPUS data pengajuan (konfirmasi inline)
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  BATAS_BOOKING_JAM_DEFAULT,
  buatNoKontrak,
  formatRupiah,
  hariIniJakarta,
  tanggalJakarta,
} from "@/lib/sewa-helper";

export default function PanelAksiAdminSewa({ sewa }) {
  const router = useRouter();
  const tagihanAwal =
    sewa.tagihan.find((t) => t.jenisTagihan === "AWAL") || null;

  // State form SETUJUI (timer booking 1-2 jam)
  const [durasiJamBooking, setDurasiJamBooking] = useState(
    String(BATAS_BOOKING_JAM_DEFAULT)
  );

  // State form TOLAK
  const [alasanTolak, setAlasanTolak] = useState("");

  // State form TERBITKAN_KONTRAK
  const [noKontrak, setNoKontrak] = useState(sewa.noKontrak || "");
  const [tglKontrak, setTglKontrak] = useState(
    sewa.tglKontrak ? tanggalJakarta(sewa.tglKontrak) : hariIniJakarta()
  );

  // State form SERAH_TERIMA
  const [jumlahKunci, setJumlahKunci] = useState("2");
  const [beritaAcara, setBeritaAcara] = useState(
    "Kunci kamar dan akses gerbang diserahkan dalam kondisi baik. Kasur, lemari, lampu, dan fasilitas kamar berfungsi normal."
  );

  // State form BATAL & konfirmasi inline
  const [alasanBatal, setAlasanBatal] = useState("");
  const [konfirmasiBatal, setKonfirmasiBatal] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  // State status request & pesan respons API
  const [aksiAktif, setAksiAktif] = useState("");
  const [pesanError, setPesanError] = useState("");
  const [errorsField, setErrorsField] = useState({});
  const [pesanSukses, setPesanSukses] = useState("");

  // Pratinjau nomor kontrak otomatis (KTR-YYYY-XXX) jika input noKontrak dibiarkan kosong
  const pratinjauNoKontrak = buatNoKontrak(
    sewa.id,
    tglKontrak ? `${tglKontrak}T00:00:00.000Z` : new Date()
  );

  // Helper pemanggil PATCH /api/sewa/[id]
  async function kirimPatch(payload, namaAksi) {
    setAksiAktif(namaAksi);
    setPesanError("");
    setPesanSukses("");
    setErrorsField({});

    try {
      const respons = await fetch(`/api/sewa/${sewa.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const hasil = await respons.json();
      if (!respons.ok) {
        setPesanError(hasil.error || "Gagal memproses perubahan status sewa.");
        if (hasil.errors && typeof hasil.errors === "object") {
          setErrorsField(hasil.errors);
        }
        return null;
      }

      setPesanSukses(hasil.message || "Perubahan berhasil disimpan.");
      setKonfirmasiBatal(false);

      // Sinkronkan input kontrak jika server baru saja men-generate nomor kontrak otomatis
      if (namaAksi === "TERBITKAN_KONTRAK" && hasil.data) {
        if (hasil.data.noKontrak) setNoKontrak(hasil.data.noKontrak);
        if (hasil.data.tglKontrak) {
          setTglKontrak(tanggalJakarta(hasil.data.tglKontrak));
        }
      }

      router.refresh();
      return hasil;
    } catch {
      setPesanError("Gagal terhubung ke server. Periksa koneksi dan coba lagi.");
      return null;
    } finally {
      setAksiAktif("");
    }
  }

  // Handler hapus data pengajuan (DELETE /api/sewa/[id])
  async function handleHapus() {
    setAksiAktif("HAPUS");
    setPesanError("");
    setPesanSukses("");

    try {
      const respons = await fetch(`/api/sewa/${sewa.id}`, {
        method: "DELETE",
      });
      const hasil = await respons.json();

      if (!respons.ok) {
        setPesanError(hasil.error || "Gagal menghapus data sewa.");
        return;
      }

      router.push("/admin/sewa");
      router.refresh();
    } catch {
      setPesanError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setAksiAktif("");
    }
  }

  // Aturan kesiapan aksi sesuai validasi di src/app/api/sewa/[id]/route.js
  const tagihanAwalLunas = tagihanAwal?.status === "LUNAS";
  const siapSerahTerima = Boolean(sewa.noKontrak) && tagihanAwalLunas;
  const bisaBatal =
    (sewa.status === "MENGAJUKAN" || sewa.status === "DISETUJUI") &&
    !tagihanAwalLunas;
  const bisaHapus =
    ["MENGAJUKAN", "DITOLAK", "BATAL"].includes(sewa.status) &&
    !sewa.tagihan.some((t) =>
      ["LUNAS", "MENUNGGU_VERIFIKASI"].includes(t.status)
    );

  return (
    <div className="space-y-5">
      {/* Banner Error & Sukses */}
      {pesanError ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{pesanError}</p>
        </div>
      ) : null}

      {pesanSukses ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{pesanSukses}</p>
        </div>
      ) : null}

      {/* STATUS: MENGAJUKAN -> Verifikasi Setujui (1-2 jam) atau Tolak */}
      {sewa.status === "MENGAJUKAN" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Form Setujui Pengajuan */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await kirimPatch(
                {
                  aksi: "SETUJUI",
                  durasiJamBooking: Number(durasiJamBooking),
                },
                "SETUJUI"
              );
            }}
            className="space-y-4 rounded-xl border border-teal-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2 text-teal-800">
              <Clock className="h-4 w-4" />
              <h3 className="text-base font-semibold">Setujui Pengajuan</h3>
            </div>
            <p className="text-xs text-slate-600">
              Menyetujui pengajuan akan mengubah status kamar{" "}
              <strong>{sewa.kamar.nomor}</strong> menjadi{" "}
              <strong>DIPESAN</strong> dan memulai hitung mundur batas bayar.
            </p>

            <div>
              <label
                htmlFor="durasiJamBooking"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Durasi Penahanan Kamar (Timer Booking)
              </label>
              <select
                id="durasiJamBooking"
                value={durasiJamBooking}
                onChange={(e) => setDurasiJamBooking(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
              >
                <option value="1">1 Jam (60 menit)</option>
                <option value="2">2 Jam (120 menit — default)</option>
              </select>
              {errorsField.durasiJamBooking ? (
                <p className="mt-1 text-xs text-red-600">
                  {errorsField.durasiJamBooking}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={Boolean(aksiAktif)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {aksiAktif === "SETUJUI" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyetujui...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Setujui & Kunci Kamar
                </>
              )}
            </button>
          </form>

          {/* Form Tolak Pengajuan */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const hasil = await kirimPatch(
                { aksi: "TOLAK", alasanTolak },
                "TOLAK"
              );
              if (hasil) setAlasanTolak("");
            }}
            className="space-y-4 rounded-xl border border-red-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2 text-red-800">
              <XCircle className="h-4 w-4" />
              <h3 className="text-base font-semibold">Tolak Pengajuan</h3>
            </div>
            <p className="text-xs text-slate-600">
              Kamar tetap berstatus <strong>KOSONG</strong> dan alasan penolakan
              akan terlihat oleh calon penyewa.
            </p>

            <div>
              <label
                htmlFor="alasanTolak"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Alasan Penolakan
              </label>
              <textarea
                id="alasanTolak"
                rows={3}
                value={alasanTolak}
                onChange={(e) => setAlasanTolak(e.target.value)}
                placeholder="Contoh: Tanggal masuk terlalu mendadak, kamar sedang dibersihkan hingga akhir pekan."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
                required
              />
              {errorsField.alasanTolak ? (
                <p className="mt-1 text-xs text-red-600">
                  {errorsField.alasanTolak}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  Minimal 5 karakter.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={Boolean(aksiAktif)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {aksiAktif === "TOLAK" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menolak...
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  Tolak Pengajuan
                </>
              )}
            </button>
          </form>
        </div>
      ) : null}

      {/* STATUS: DISETUJUI -> Terbitkan Kontrak & Serah Terima Kunci */}
      {sewa.status === "DISETUJUI" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Langkah 1: Terbitkan / Edit Kontrak + Tagihan Awal */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await kirimPatch(
                {
                  aksi: "TERBITKAN_KONTRAK",
                  noKontrak: noKontrak.trim() || undefined,
                  tglKontrak: tglKontrak || undefined,
                },
                "TERBITKAN_KONTRAK"
              );
            }}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900">
                <FileText className="h-4 w-4 text-teal-600" />
                <h3 className="text-base font-semibold">
                  {sewa.noKontrak
                    ? "Perbarui Data Kontrak"
                    : "Terbitkan Kontrak & Tagihan Awal"}
                </h3>
              </div>
              {sewa.noKontrak ? (
                <Link
                  href={`/admin/sewa/${sewa.id}/kontrak`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                >
                  Lihat Kontrak
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : null}
            </div>

            {tagihanAwalLunas ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                Tagihan awal sudah <strong>LUNAS</strong>. Nomor kontrak{" "}
                <strong>{sewa.noKontrak}</strong> sudah terkunci dan siap untuk
                serah terima kunci.
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600">
                  {tagihanAwal
                    ? "Tagihan awal sudah dibuat. Nomor atau tanggal kontrak masih dapat diperbarui selama tagihan belum lunas."
                    : `Menerbitkan kontrak otomatis membuat 1 tagihan AWAL sebesar ${formatRupiah(
                        sewa.kamar.hargaPerBulan + sewa.kamar.nominalDeposit
                      )} (sewa bulan ke-1 + deposit).`}
                </p>

                <div>
                  <label
                    htmlFor="noKontrak"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Nomor Kontrak{" "}
                    <span className="font-normal text-slate-400">(opsional)</span>
                  </label>
                  <input
                    id="noKontrak"
                    type="text"
                    value={noKontrak}
                    onChange={(e) => setNoKontrak(e.target.value)}
                    placeholder={`Kosongkan untuk otomatis: ${pratinjauNoKontrak}`}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                  {errorsField.noKontrak ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errorsField.noKontrak}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="tglKontrak"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Tanggal Kontrak
                  </label>
                  <input
                    id="tglKontrak"
                    type="date"
                    value={tglKontrak}
                    onChange={(e) => setTglKontrak(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100"
                  />
                  {errorsField.tglKontrak ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errorsField.tglKontrak}
                    </p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={Boolean(aksiAktif)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                >
                  {aksiAktif === "TERBITKAN_KONTRAK" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      {sewa.noKontrak
                        ? "Simpan Perubahan Kontrak"
                        : "Terbitkan Kontrak & Tagihan Awal"}
                    </>
                  )}
                </button>
              </>
            )}
          </form>

          {/* Langkah 2: Serah Terima Kunci & Berita Acara Awal */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await kirimPatch(
                {
                  aksi: "SERAH_TERIMA",
                  jumlahKunci: Number(jumlahKunci),
                  beritaAcara,
                },
                "SERAH_TERIMA"
              );
            }}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2 text-slate-900">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-semibold">
                Serah Terima Kunci & Aktivasi Sewa
              </h3>
            </div>

            {!siapSerahTerima ? (
              <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="font-semibold">
                  Syarat sebelum serah terima kunci:
                </p>
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    {sewa.noKontrak
                      ? `Kontrak sudah diterbitkan (${sewa.noKontrak}).`
                      : "Kontrak & tagihan awal belum diterbitkan."}
                  </li>
                  <li>
                    {tagihanAwalLunas
                      ? "Tagihan awal sudah LUNAS."
                      : `Status tagihan awal saat ini: ${
                          tagihanAwal
                            ? tagihanAwal.status.replaceAll("_", " ")
                            : "BELUM DIBUAT"
                        } (wajib LUNAS terlebih dulu).`}
                  </li>
                </ul>
                {tagihanAwal && !tagihanAwalLunas ? (
                  <Link
                    href="/admin/pembayaran"
                    className="mt-1 inline-flex items-center gap-1 font-semibold text-amber-950 underline"
                  >
                    Buka Verifikasi Pembayaran
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                ) : null}
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600">
                  Mencatat serah terima kunci akan mengubah sewa menjadi{" "}
                  <strong>AKTIF</strong> dan status kamar{" "}
                  <strong>{sewa.kamar.nomor}</strong> menjadi{" "}
                  <strong>TERISI</strong>.
                </p>

                <div>
                  <label
                    htmlFor="jumlahKunci"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Jumlah Kunci Diserahkan
                  </label>
                  <input
                    id="jumlahKunci"
                    type="number"
                    min={1}
                    max={10}
                    value={jumlahKunci}
                    onChange={(e) => setJumlahKunci(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                    required
                  />
                  {errorsField.jumlahKunci ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errorsField.jumlahKunci}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="beritaAcara"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Catatan Berita Acara Awal
                  </label>
                  <textarea
                    id="beritaAcara"
                    rows={3}
                    value={beritaAcara}
                    onChange={(e) => setBeritaAcara(e.target.value)}
                    placeholder="Catat kondisi kamar, perabotan, kunci yang diserahkan, dan kesepakatan awal."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                    required
                  />
                  {errorsField.beritaAcara ? (
                    <p className="mt-1 text-xs text-red-600">
                      {errorsField.beritaAcara}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">
                      Minimal 10 karakter.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={Boolean(aksiAktif)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {aksiAktif === "SERAH_TERIMA" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      Selesaikan Serah Terima & Aktifkan Sewa
                    </>
                  )}
                </button>
              </>
            )}
          </form>
        </div>
      ) : null}

      {/* ZONA AKSI TAMBAHAN: Batalkan Booking / Hapus Pengajuan */}
      {bisaBatal || bisaHapus ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Aksi Pembatalan / Pembersihan Data
              </p>
              <p className="text-xs text-slate-500">
                Gunakan jika calon penyewa membatalkan manual atau data pengajuan
                perlu dibersihkan.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {bisaBatal && !konfirmasiBatal ? (
                <button
                  type="button"
                  onClick={() => {
                    setKonfirmasiBatal(true);
                    setKonfirmasiHapus(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Batalkan Booking
                </button>
              ) : null}

              {bisaHapus && !konfirmasiHapus ? (
                <button
                  type="button"
                  onClick={() => {
                    setKonfirmasiHapus(true);
                    setKonfirmasiBatal(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Data
                </button>
              ) : null}
            </div>
          </div>

          {/* Konfirmasi Inline: BATAL */}
          {konfirmasiBatal ? (
            <div className="mt-4 space-y-3 border-t border-slate-200 pt-3">
              <input
                type="text"
                value={alasanBatal}
                onChange={(e) => setAlasanBatal(e.target.value)}
                placeholder="Catatan pembatalan (opsional), mis: Penyewa batal pindah."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setKonfirmasiBatal(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={Boolean(aksiAktif)}
                  onClick={() =>
                    kirimPatch(
                      {
                        aksi: "BATAL",
                        alasanTolak: alasanBatal.trim() || undefined,
                      },
                      "BATAL"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {aksiAktif === "BATAL" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Ya, Batalkan & Kosongkan Kamar
                </button>
              </div>
            </div>
          ) : null}

          {/* Konfirmasi Inline: HAPUS */}
          {konfirmasiHapus ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs">
              <p className="text-red-700">
                Data pengajuan ini akan dihapus permanen dari database. Lanjutkan?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKonfirmasiHapus(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={Boolean(aksiAktif)}
                  onClick={handleHapus}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {aksiAktif === "HAPUS" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Ya, Hapus Permanen
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
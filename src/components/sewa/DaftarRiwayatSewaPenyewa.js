"use client";

/**
 * src/components/sewa/DaftarRiwayatSewaPenyewa.js
 * Daftar riwayat dan status pengajuan sewa milik penyewa yang sedang login.
 * Mendukung:
 * - Countdown timer booking 1-2 jam untuk status DISETUJUI (menahan bila MENUNGGU_VERIFIKASI / LUNAS).
 * - Tautan cepat ke halaman /penyewa/tagihan (serah terima ke Fitur 4).
 * - Pembatalan booking (PATCH /api/sewa/[id]) & hapus pengajuan (DELETE /api/sewa/[id])
 *   dengan konfirmasi inline agar tidak salah klik.
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  LABEL_STATUS_SEWA,
  formatRupiah,
  formatTanggalIndo,
  hitungTglSelesai,
} from "@/lib/sewa-helper";
import CountdownBooking from "@/components/sewa/CountdownBooking";

export default function DaftarRiwayatSewaPenyewa({ daftarSewa }) {
  const router = useRouter();

  // State konfirmasi inline: null atau { id: number, tipe: "BATAL" | "HAPUS" }
  const [konfirmasi, setKonfirmasi] = useState(null);
  const [sedangProsesId, setSedangProsesId] = useState(null);
  const [pesanError, setPesanError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");

  // Menjalankan pembatalan booking lewat PATCH /api/sewa/[id]
  async function handleBatalkan(sewaId) {
    setPesanError("");
    setPesanSukses("");
    setSedangProsesId(sewaId);

    try {
      const respons = await fetch(`/api/sewa/${sewaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "BATAL" }),
      });

      const hasil = await respons.json();
      if (!respons.ok) {
        setPesanError(hasil.error || "Gagal membatalkan booking.");
        return;
      }

      setPesanSukses(hasil.message || "Booking berhasil dibatalkan.");
      setKonfirmasi(null);
      router.refresh();
    } catch {
      setPesanError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSedangProsesId(null);
    }
  }

  // Menghapus pengajuan berstatus MENGAJUKAN lewat DELETE /api/sewa/[id]
  async function handleHapus(sewaId) {
    setPesanError("");
    setPesanSukses("");
    setSedangProsesId(sewaId);

    try {
      const respons = await fetch(`/api/sewa/${sewaId}`, {
        method: "DELETE",
      });

      const hasil = await respons.json();
      if (!respons.ok) {
        setPesanError(hasil.error || "Gagal menghapus pengajuan sewa.");
        return;
      }

      setPesanSukses(hasil.message || "Pengajuan sewa berhasil dihapus.");
      setKonfirmasi(null);
      router.refresh();
    } catch {
      setPesanError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setSedangProsesId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Riwayat & Status Pengajuan Sewa
          </h2>
          <p className="text-sm text-slate-600">
            Pantau proses persetujuan admin, batas waktu pembayaran, kontrak, dan kunci kamar.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {daftarSewa.length} pengajuan
        </span>
      </div>

      {/* Feedback Banner */}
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

      {/* Empty State */}
      {daftarSewa.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <BedDouble className="mx-auto h-9 w-9 text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-800">
            Kamu belum memiliki riwayat pengajuan sewa.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Kirim pengajuan sewa pertama melalui formulir di atas untuk mulai memesan kamar.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {daftarSewa.map((sewa) => {
            const infoStatus = LABEL_STATUS_SEWA[sewa.status] || {
              label: sewa.status,
              warna: "bg-slate-100 text-slate-700 border-slate-200",
            };
            const tagihanAwal = sewa.tagihan.find((t) => t.jenisTagihan === "AWAL") || null;
            const perkiraanSelesai = hitungTglSelesai(sewa.tglMasuk, sewa.durasiBulan);
            const sedangDiproses = sedangProsesId === sewa.id;

            // Penyewa tidak boleh batal sendiri jika tagihan AWAL sudah dikirim bukti / lunas
            const bisaBatal =
              sewa.status === "MENGAJUKAN" ||
              (sewa.status === "DISETUJUI" &&
                !["MENUNGGU_VERIFIKASI", "LUNAS"].includes(tagihanAwal?.status));
            const bisaHapus = sewa.status === "MENGAJUKAN";
            const konfirmasiBatalAktif =
              konfirmasi?.id === sewa.id && konfirmasi?.tipe === "BATAL";
            const konfirmasiHapusAktif =
              konfirmasi?.id === sewa.id && konfirmasi?.tipe === "HAPUS";

            return (
              <article
                key={sewa.id}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                {/* Header Kartu */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        Kamar {sewa.kamar.nomor}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${infoStatus.warna}`}
                      >
                        {infoStatus.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Masuk {formatTanggalIndo(sewa.tglMasuk)} · Durasi {sewa.durasiBulan} bulan · Perkiraan selesai {formatTanggalIndo(perkiraanSelesai)}
                    </p>
                  </div>

                  <div className="text-left text-xs text-slate-600 sm:text-right">
                    <p>{formatRupiah(sewa.kamar.hargaPerBulan)}/bulan</p>
                    <p className="mt-0.5">Deposit {formatRupiah(sewa.kamar.nominalDeposit)}</p>
                  </div>
                </div>

                {/* Countdown Timer & Info Tagihan Awal untuk status DISETUJUI */}
                {sewa.status === "DISETUJUI" ? (
                  <div className="space-y-3">
                    <CountdownBooking
                      bookingExpiredAt={sewa.bookingExpiredAt}
                      statusTagihanAwal={tagihanAwal?.status || null}
                    />

                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <FileText className="h-3.5 w-3.5" />
                          Nomor & Tanggal Kontrak
                        </p>
                        {sewa.noKontrak ? (
                          <p className="mt-1 font-semibold text-slate-900">
                            {sewa.noKontrak}{" "}
                            <span className="font-normal text-slate-600">
                              ({formatTanggalIndo(sewa.tglKontrak)})
                            </span>
                          </p>
                        ) : (
                          <p className="mt-1 text-xs text-slate-600">
                            Menunggu admin menerbitkan kontrak & tagihan awal.
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-500">Tagihan Awal</p>
                        {tagihanAwal ? (
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-slate-900">
                                {formatRupiah(tagihanAwal.jumlah)}
                              </span>
                              <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                                {tagihanAwal.status.replaceAll("_", " ")}
                              </span>
                            </div>
                            <Link
                              href="/penyewa/tagihan"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              Bayar di Tagihan
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-slate-600">
                            Belum diterbitkan oleh admin.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Ringkasan Kontrak & Kunci untuk status AKTIF */}
                {sewa.status === "AKTIF" ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm text-slate-800">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                          <FileText className="h-3.5 w-3.5" />
                          Kontrak Sewa Aktif
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {sewa.noKontrak || "-"}
                        </p>
                        <p className="text-xs text-slate-600">
                          Tanggal kontrak: {formatTanggalIndo(sewa.tglKontrak)}
                        </p>
                      </div>
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                          <KeyRound className="h-3.5 w-3.5" />
                          Serah Terima Kunci
                        </p>
                        <p className="mt-1 font-semibold text-slate-900">
                          {sewa.jumlahKunci ?? 0} kunci diterima
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-xs font-medium text-emerald-800">Berita Acara Awal</p>
                        <p className="mt-0.5 text-xs text-slate-700">
                          {sewa.beritaAcara || "-"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Alasan Penolakan / Pembatalan */}
                {(sewa.status === "DITOLAK" || sewa.status === "BATAL") && sewa.alasanTolak ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <span className="font-semibold">Catatan:</span> {sewa.alasanTolak}
                  </div>
                ) : null}

                {/* Info Selesai (Check-out dari Fitur 5) */}
                {sewa.status === "SELESAI" ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    Kontrak {sewa.noKontrak || "-"} telah selesai pada{" "}
                    <strong>{formatTanggalIndo(sewa.tglKeluar)}</strong>.
                  </div>
                ) : null}

                {/* Info & Aksi untuk Pengajuan yang masih berjalan */}
                {bisaBatal || bisaHapus ? (
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    {konfirmasiBatalAktif ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-600">Yakin batalkan pengajuan/booking ini?</span>
                        <button
                          type="button"
                          disabled={sedangDiproses}
                          onClick={() => handleBatalkan(sewa.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                        >
                          {sedangDiproses ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          Ya, Batalkan
                        </button>
                        <button
                          type="button"
                          disabled={sedangDiproses}
                          onClick={() => setKonfirmasi(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Tidak
                        </button>
                      </div>
                    ) : konfirmasiHapusAktif ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-600">Hapus pengajuan ini secara permanen?</span>
                        <button
                          type="button"
                          disabled={sedangDiproses}
                          onClick={() => handleHapus(sewa.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {sedangDiproses ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          disabled={sedangDiproses}
                          onClick={() => setKonfirmasi(null)}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Tidak
                        </button>
                      </div>
                    ) : (
                      <>
                        {bisaBatal ? (
                          <button
                            type="button"
                            onClick={() => setKonfirmasi({ id: sewa.id, tipe: "BATAL" })}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Batalkan
                          </button>
                        ) : null}

                        {bisaHapus ? (
                          <button
                            type="button"
                            onClick={() => setKonfirmasi({ id: sewa.id, tipe: "HAPUS" })}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus Pengajuan
                          </button>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
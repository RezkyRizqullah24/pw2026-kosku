"use client";

/**
 * src/components/sewa/FormAjukanSewa.js
 * Form interaktif pengajuan sewa kamar (Fitur 3 - tanpa NIK / foto KTP).
 * Mengirim data ke POST /api/sewa, menampilkan pesan error validasi Zod per field,
 * dan menghitung ringkasan estimasi biaya awal (sewa bulan 1 + deposit) secara langsung.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BedDouble,
  Calendar,
  CheckCircle2,
  Info,
  Loader2,
  Send,
  User,
} from "lucide-react";
import {
  formatRupiah,
  formatTanggalIndo,
  hariIniJakarta,
  hitungTglSelesai,
  parseTanggalDateOnly,
} from "@/lib/sewa-helper";

export default function FormAjukanSewa({
  kamarKosong,
  profilPenyewa,
  userDefault,
  kamarIdAwal,
}) {
  const router = useRouter();
  const hariIni = hariIniJakarta();
  const butuhProfilBaru = !profilPenyewa;

  // Tentukan kamar awal dari query URL (?kamarId=...) jika valid, jika tidak pakai kamar kosong pertama
  const kamarDefaultId = kamarIdAwal
    ? String(kamarIdAwal)
    : kamarKosong[0]
      ? String(kamarKosong[0].id)
      : "";

  // State data sewa
  const [kamarId, setKamarId] = useState(kamarDefaultId);
  const [tglMasuk, setTglMasuk] = useState(hariIni);
  const [durasiBulan, setDurasiBulan] = useState("6");

  // State profil penyewa (hanya dikirim ke server jika user belum punya profil di tabel penyewa)
  const [profil, setProfil] = useState({
    nama: userDefault?.name || "",
    tanggalLahir: "",
    noHp: "",
    email: userDefault?.email || "",
    alamatAsal: "",
    kontakDarurat: "",
    pekerjaan: "",
  });

  // State status pengiriman dan pesan error dari server (Zod)
  const [sedangKirim, setSedangKirim] = useState(false);
  const [errorsField, setErrorsField] = useState({});
  const [pesanError, setPesanError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");

  // Cari objek kamar terpilih berdasarkan dropdown (fallback ke kamar pertama bila daftar baru berubah)
  const kamarTerpilih =
    kamarKosong.find((item) => String(item.id) === String(kamarId)) ||
    kamarKosong[0] ||
    null;

  // Hitung estimasi tanggal selesai dan total tagihan bulan pertama untuk pratinjau penyewa
  const tglMasukObj = parseTanggalDateOnly(tglMasuk);
  const durasiAngka = Number(durasiBulan);
  const durasiValid = Number.isInteger(durasiAngka) && durasiAngka >= 1 && durasiAngka <= 24;
  const perkiraanSelesai =
    tglMasukObj && durasiValid ? hitungTglSelesai(tglMasukObj, durasiAngka) : null;
  const totalTagihanAwal = kamarTerpilih
    ? kamarTerpilih.hargaPerBulan + kamarTerpilih.nominalDeposit
    : 0;

  // Helper pembaruan input profil penyewa sekaligus menghapus error lama pada field tersebut
  function ubahProfil(field, value) {
    setProfil((sebelumnya) => ({ ...sebelumnya, [field]: value }));
    if (errorsField[field]) {
      setErrorsField((sebelumnya) => {
        const baru = { ...sebelumnya };
        delete baru[field];
        return baru;
      });
    }
  }

  // Handler submit form -> POST /api/sewa
  async function handleSubmit(event) {
    event.preventDefault();
    setPesanError("");
    setPesanSukses("");
    setErrorsField({});

    if (!kamarTerpilih) {
      setPesanError("Pilih kamar kosong terlebih dahulu.");
      return;
    }

    setSedangKirim(true);

    try {
      const payload = {
        kamarId: kamarTerpilih.id,
        tglMasuk,
        durasiBulan: Number(durasiBulan),
        ...(butuhProfilBaru ? { profilPenyewa: profil } : {}),
      };

      const respons = await fetch("/api/sewa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const hasil = await respons.json();

      if (!respons.ok) {
        setPesanError(hasil.error || "Pengajuan sewa gagal dikirim.");
        if (hasil.errors && typeof hasil.errors === "object") {
          setErrorsField(hasil.errors);
        }
        return;
      }

      setPesanSukses(
        hasil.message || "Pengajuan sewa berhasil dikirim. Menunggu konfirmasi admin."
      );

      // Reset durasi & muat ulang data Server Component supaya riwayat langsung tampil terbaru
      setDurasiBulan("6");
      router.refresh();
    } catch {
      setPesanError("Gagal terhubung ke server. Periksa koneksi internet dan coba lagi.");
    } finally {
      setSedangKirim(false);
    }
  }

  // Empty state jika seluruh kamar di database sedang DIPESAN atau TERISI
  if (kamarKosong.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <BedDouble className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          Belum ada kamar kosong tersedia
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Saat ini semua kamar sedang dipesan atau terisi. Silakan cek kembali beberapa saat lagi.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Judul Form */}
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Formulir Pengajuan Sewa Baru
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Pilih kamar kosong, tentukan tanggal masuk dan durasi sewa. Pengajuan ini tidak meminta NIK maupun foto KTP.
        </p>
      </div>

      {/* Banner Error / Sukses */}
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

      {/* BAGIAN 1: Pilihan Kamar & Jadwal Sewa */}
      <div className="space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <BedDouble className="h-4 w-4 text-emerald-600" />
          1. Pilihan Kamar & Jadwal Sewa
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Select Kamar Kosong */}
          <div className="md:col-span-1">
            <label
              htmlFor="kamarId"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Kamar Kosong
            </label>
            <select
              id="kamarId"
              name="kamarId"
              value={kamarTerpilih ? String(kamarTerpilih.id) : ""}
              onChange={(e) => {
                setKamarId(e.target.value);
                setErrorsField((prev) => ({ ...prev, kamarId: undefined }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              {kamarKosong.map((kamar) => (
                <option key={kamar.id} value={String(kamar.id)}>
                  Kamar {kamar.nomor} — {formatRupiah(kamar.hargaPerBulan)}/bln
                </option>
              ))}
            </select>
            {errorsField.kamarId ? (
              <p className="mt-1 text-xs text-red-600">{errorsField.kamarId}</p>
            ) : null}
          </div>

          {/* Input Tanggal Masuk */}
          <div>
            <label
              htmlFor="tglMasuk"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Tanggal Masuk
            </label>
            <input
              id="tglMasuk"
              name="tglMasuk"
              type="date"
              min={hariIni}
              value={tglMasuk}
              onChange={(e) => {
                setTglMasuk(e.target.value);
                setErrorsField((prev) => ({ ...prev, tglMasuk: undefined }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              required
            />
            {errorsField.tglMasuk ? (
              <p className="mt-1 text-xs text-red-600">{errorsField.tglMasuk}</p>
            ) : null}
          </div>

          {/* Input Durasi Sewa (1-24 Bulan) */}
          <div>
            <label
              htmlFor="durasiBulan"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Durasi Sewa (bulan)
            </label>
            <input
              id="durasiBulan"
              name="durasiBulan"
              type="number"
              min={1}
              max={24}
              value={durasiBulan}
              onChange={(e) => {
                setDurasiBulan(e.target.value);
                setErrorsField((prev) => ({ ...prev, durasiBulan: undefined }));
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              required
            />
            {errorsField.durasiBulan ? (
              <p className="mt-1 text-xs text-red-600">{errorsField.durasiBulan}</p>
            ) : (
              <p className="mt-1 text-xs text-slate-500">Minimal 1 bulan, maksimal 24 bulan.</p>
            )}
          </div>
        </div>

        {/* Kartu Ringkasan Kamar Terpilih & Estimasi Tagihan Awal */}
        {kamarTerpilih ? (
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Detail Kamar {kamarTerpilih.nomor}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {kamarTerpilih.fasilitas.length > 0 ? (
                  kamarTerpilih.fasilitas.map((fas) => (
                    <span
                      key={fas.id}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-700"
                    >
                      {fas.nama}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Belum ada data fasilitas.</span>
                )}
              </div>
              {perkiraanSelesai ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  Perkiraan selesai sewa: <strong className="text-slate-800">{formatTanggalIndo(perkiraanSelesai)}</strong>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5 text-sm md:border-l md:border-slate-200 md:pl-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Estimasi Tagihan Awal
              </p>
              <div className="flex justify-between text-slate-700">
                <span>Sewa bulan ke-1</span>
                <span>{formatRupiah(kamarTerpilih.hargaPerBulan)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Deposit kamar (dapat kembali)</span>
                <span>{formatRupiah(kamarTerpilih.nominalDeposit)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-slate-900">
                <span>Total Tagihan Awal</span>
                <span className="text-emerald-700">{formatRupiah(totalTagihanAwal)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* BAGIAN 2: Profil Penyewa (tanpa NIK/KTP) */}
      <div className="space-y-4 border-t border-slate-100 pt-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <User className="h-4 w-4 text-emerald-600" />
          2. Data Diri Penyewa (Tanpa KTP / NIK)
        </h3>

        {profilPenyewa ? (
          // Jika profil sudah pernah tersimpan di database, tampilkan ringkasannya saja
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-slate-700">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <Info className="h-3.5 w-3.5" />
              Data diri sudah tercatat dan akan otomatis digunakan untuk pengajuan ini.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <p><span className="text-slate-500">Nama:</span> <strong className="text-slate-900">{profilPenyewa.nama}</strong></p>
              <p><span className="text-slate-500">Tanggal Lahir:</span> <strong className="text-slate-900">{formatTanggalIndo(profilPenyewa.tanggalLahir)}</strong></p>
              <p><span className="text-slate-500">No. HP:</span> <strong className="text-slate-900">{profilPenyewa.noHp}</strong></p>
              <p><span className="text-slate-500">Email:</span> <strong className="text-slate-900">{profilPenyewa.email}</strong></p>
              <p><span className="text-slate-500">Pekerjaan:</span> <strong className="text-slate-900">{profilPenyewa.pekerjaan}</strong></p>
              <p><span className="text-slate-500">Kontak Darurat:</span> <strong className="text-slate-900">{profilPenyewa.kontakDarurat}</strong></p>
              <p className="sm:col-span-2"><span className="text-slate-500">Alamat Asal:</span> <strong className="text-slate-900">{profilPenyewa.alamatAsal}</strong></p>
            </div>
          </div>
        ) : (
          // Jika akun baru pertama kali mengajukan sewa, wajib isi 7 field profil tanpa KTP
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nama" className="mb-1.5 block text-sm font-medium text-slate-700">
                Nama Lengkap
              </label>
              <input
                id="nama"
                type="text"
                value={profil.nama}
                onChange={(e) => ubahProfil("nama", e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.nama ? <p className="mt-1 text-xs text-red-600">{errorsField.nama}</p> : null}
            </div>

            <div>
              <label htmlFor="tanggalLahir" className="mb-1.5 block text-sm font-medium text-slate-700">
                Tanggal Lahir
              </label>
              <input
                id="tanggalLahir"
                type="date"
                max={hariIni}
                value={profil.tanggalLahir}
                onChange={(e) => ubahProfil("tanggalLahir", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.tanggalLahir ? (
                <p className="mt-1 text-xs text-red-600">{errorsField.tanggalLahir}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="noHp" className="mb-1.5 block text-sm font-medium text-slate-700">
                Nomor HP / WhatsApp
              </label>
              <input
                id="noHp"
                type="tel"
                value={profil.noHp}
                onChange={(e) => ubahProfil("noHp", e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.noHp ? <p className="mt-1 text-xs text-red-600">{errorsField.noHp}</p> : null}
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email Aktif
              </label>
              <input
                id="email"
                type="email"
                value={profil.email}
                onChange={(e) => ubahProfil("email", e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.email ? <p className="mt-1 text-xs text-red-600">{errorsField.email}</p> : null}
            </div>

            <div>
              <label htmlFor="pekerjaan" className="mb-1.5 block text-sm font-medium text-slate-700">
                Pekerjaan / Status
              </label>
              <input
                id="pekerjaan"
                type="text"
                value={profil.pekerjaan}
                onChange={(e) => ubahProfil("pekerjaan", e.target.value)}
                placeholder="Contoh: Mahasiswa / Karyawan Swasta"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.pekerjaan ? (
                <p className="mt-1 text-xs text-red-600">{errorsField.pekerjaan}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="kontakDarurat" className="mb-1.5 block text-sm font-medium text-slate-700">
                Kontak Darurat
              </label>
              <input
                id="kontakDarurat"
                type="text"
                value={profil.kontakDarurat}
                onChange={(e) => ubahProfil("kontakDarurat", e.target.value)}
                placeholder="Contoh: 081298765432 - Orang Tua"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.kontakDarurat ? (
                <p className="mt-1 text-xs text-red-600">{errorsField.kontakDarurat}</p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="alamatAsal" className="mb-1.5 block text-sm font-medium text-slate-700">
                Alamat Asal
              </label>
              <textarea
                id="alamatAsal"
                rows={2}
                value={profil.alamatAsal}
                onChange={(e) => ubahProfil("alamatAsal", e.target.value)}
                placeholder="Contoh: Jl. Merdeka No. 12, Bandung"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                required
              />
              {errorsField.alamatAsal ? (
                <p className="mt-1 text-xs text-red-600">{errorsField.alamatAsal}</p>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Tombol Submit */}
      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-500">
          Setelah disetujui admin, kamar akan ditahan 1–2 jam untuk pembayaran awal.
        </p>

        <button
          type="submit"
          disabled={sedangKirim}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sedangKirim ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Mengirim...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Kirim Pengajuan Sewa
            </>
          )}
        </button>
      </div>
    </form>
  );
}
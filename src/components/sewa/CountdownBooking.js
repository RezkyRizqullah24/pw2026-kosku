"use client";

/**
 * src/components/sewa/CountdownBooking.js
 * Komponen countdown timer untuk booking kamar berstatus DISETUJUI (batas 1-2 jam).
 * - Jika tagihan AWAL sudah MENUNGGU_VERIFIKASI atau LUNAS, timer dihentikan dan
 *   diganti keterangan bahwa booking sedang ditahan (sesuai kesepakatan Fitur 4).
 * - Jika waktu habis saat belum bayar, komponen memanggil router.refresh() satu kali
 *   agar server menjalankan batalkanBookingKadaluarsa() dan memperbarui status otomatis.
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";

/**
 * Mengubah timestamp ISO UTC menjadi tampilan jam WIB yang mudah dibaca.
 * Berbeda dari formatTanggalIndo() (yang khusus kolom @db.Date dengan zona UTC),
 * kolom bookingExpiredAt adalah timestamp nyata sehingga wajib ditampilkan dalam WIB.
 */
function formatWaktuWib(isoString) {
  if (!isoString) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

/**
 * Mengubah total detik menjadi format "JJ:MM:DD" (contoh: 5405 -> "01:30:05").
 */
function formatHitungMundur(totalDetik) {
  const jam = Math.floor(totalDetik / 3600);
  const menit = Math.floor((totalDetik % 3600) / 60);
  const detik = totalDetik % 60;

  return [jam, menit, detik]
    .map((angka) => String(angka).padStart(2, "0"))
    .join(":");
}

export default function CountdownBooking({ bookingExpiredAt, statusTagihanAwal }) {
  const router = useRouter();

  // State dimulai dari null agar HTML hasil SSR dan render pertama di browser selalu sama
  // (mencegah React hydration mismatch akibat selisih waktu Date.now()).
  const [sisaDetik, setSisaDetik] = useState(null);

  // Penanda agar router.refresh() hanya dipanggil 1 kali saat countdown menyentuh 00:00:00
  const sudahRefreshRef = useRef(false);

  // Sesuai kesepakatan Fitur 4: booking ditahan apabila bukti sudah dikirim atau sudah lunas
  const sudahLunas = statusTagihanAwal === "LUNAS";
  const menungguVerifikasi = statusTagihanAwal === "MENUNGGU_VERIFIKASI";
  const bookingDitahan = sudahLunas || menungguVerifikasi;

  useEffect(() => {
    if (!bookingExpiredAt || bookingDitahan) return;

    const targetMs = new Date(bookingExpiredAt).getTime();
    if (Number.isNaN(targetMs)) return;

    const perbaruiTimer = () => {
      const sisa = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setSisaDetik(sisa);

      if (sisa === 0 && !sudahRefreshRef.current) {
        sudahRefreshRef.current = true;
        router.refresh();
      }
    };

    // Jadwalkan pembaruan pertama via setTimeout(0) supaya tidak memicu setState sinkron di effect
    const initTimer = setTimeout(perbaruiTimer, 0);
    const interval = setInterval(perbaruiTimer, 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [bookingExpiredAt, bookingDitahan, router]);

  // Tampilan saat tagihan AWAL sudah LUNAS
  if (sudahLunas) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Pembayaran awal lunas — kamar diamankan</p>
          <p className="mt-0.5 text-xs text-emerald-700">
            Booking tidak akan dibatalkan otomatis. Menunggu admin mencatat serah terima kunci dan berita acara.
          </p>
        </div>
      </div>
    );
  }

  // Tampilan saat bukti transfer sudah diunggah dan menunggu verifikasi Admin
  if (menungguVerifikasi) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Booking ditahan — menunggu verifikasi admin</p>
          <p className="mt-0.5 text-xs text-blue-700">
            Bukti pembayaran awal sudah kamu kirim. Timer otomatis dijeda selama admin memeriksa pembayaranmu.
          </p>
        </div>
      </div>
    );
  }

  // Jika belum ada batas waktu di DB (kasus jarang)
  if (!bookingExpiredAt) {
    return null;
  }

  // Tampilan saat waktu booking sudah habis (menunggu sinkronisasi status dari server)
  if (sisaDetik === 0) {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Waktu booking telah habis</p>
          <p className="mt-0.5 text-xs text-red-700">
            Status booking sedang diperbarui otomatis oleh server. Silakan muat ulang halaman jika belum berubah.
          </p>
        </div>
      </div>
    );
  }

  // Warna peringatan berubah menjadi merah bila sisa waktu kurang dari 15 menit (900 detik)
  const hampirHabis = sisaDetik !== null && sisaDetik < 900;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
        hampirHabis
          ? "border-red-200 bg-red-50 text-red-800"
          : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Batas waktu pembayaran awal</p>
          <p className="mt-0.5 text-xs opacity-85">
            Selesaikan unggah bukti bayar sebelum {formatWaktuWib(bookingExpiredAt)} WIB agar kamar tidak otomatis dibatalkan.
          </p>
        </div>
      </div>

      <span
        className={`rounded-md px-3 py-1 font-mono text-base font-bold tracking-wider ${
          hampirHabis
            ? "bg-red-100 text-red-900"
            : "bg-amber-100 text-amber-900"
        }`}
      >
        {sisaDetik === null ? "--:--:--" : formatHitungMundur(sisaDetik)}
      </span>
    </div>
  );
}
// src/lib/tagihan-helper.js
export function formatRupiah(n) {
  return "Rp " + Number(n).toLocaleString("id-ID");
}

// Untuk kolom @db.Date (jatuh tempo)
export function formatTanggal(d) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Untuk kolom timestamp (tgl bayar)
export function formatWaktu(d) {
  if (!d) return "-";
  return new Date(d).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
}

export const LABEL_STATUS = {
  BELUM_BAYAR: "Belum Bayar",
  MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
  LUNAS: "Lunas",
  TERLAMBAT: "Terlambat",
};

export const WARNA_STATUS = {
  BELUM_BAYAR: "bg-yellow-100 text-yellow-800",
  MENUNGGU_VERIFIKASI: "bg-blue-100 text-blue-800",
  LUNAS: "bg-green-100 text-green-800",
  TERLAMBAT: "bg-red-100 text-red-800",
};

export const LABEL_VERIFIKASI = {
  MENUNGGU: "Menunggu",
  VALID: "Valid",
  DITOLAK: "Ditolak",
};

// Penyewa boleh upload bukti saat BELUM_BAYAR atau TERLAMBAT (tetap boleh walau terlambat)
export function bisaUploadBukti(status) {
  return status === "BELUM_BAYAR" || status === "TERLAMBAT";
}

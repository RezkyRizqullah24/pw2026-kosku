// src/lib/storage.js
// Helper Supabase Storage (khusus server). Jangan di-import dari Client Component.
import { createClient } from "@supabase/supabase-js";

const BUCKET = "bukti-transfer";
const MAKS_UKURAN = 2 * 1024 * 1024; // 2 MB
const TIPE_DIIZINKAN = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Konfigurasi Supabase belum diisi di .env");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Validasi file dari FormData. Mengembalikan pesan error, atau null jika valid. */
export function validasiBukti(file) {
  if (!file || typeof file === "string" || file.size === 0) {
    return "File bukti transfer wajib diunggah";
  }
  if (!TIPE_DIIZINKAN[file.type]) {
    return "Format file harus JPG, PNG, atau WEBP";
  }
  if (file.size > MAKS_UKURAN) {
    return "Ukuran file maksimal 2 MB";
  }
  return null;
}

/** Upload bukti transfer. Mengembalikan URL publik file. */
export async function uploadBuktiTransfer(file, tagihanId) {
  const pesan = validasiBukti(file);
  if (pesan) throw new Error(pesan);

  const ext = TIPE_DIIZINKAN[file.type];
  const path = `tagihan-${tagihanId}/${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = getClient();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (error) throw new Error(`Gagal upload: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Hapus file dari Storage berdasarkan URL publiknya (syarat bonus: hapus file saat data dihapus). */
export async function hapusBuktiTransfer(url) {
  if (!url) return;
  const penanda = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(penanda);
  if (idx === -1) return;

  const path = decodeURIComponent(url.slice(idx + penanda.length));
  const supabase = getClient();
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw new Error(`Gagal menghapus file: ${error.message}`);
}
// Khusus server: simpan dan hapus foto kamar di Supabase Storage
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

const BUCKET = "foto-kamar";
const TIPE = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const storage = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false },
    },
  ).storage.from(BUCKET);

// Mengembalikan pesan error, atau null kalau foto boleh dipakai
export function validasiFoto(file) {
  if (!TIPE[file.type]) return "Foto harus JPG, PNG, atau WEBP";
  if (file.size > 2 * 1024 * 1024) return "Ukuran foto maksimal 2 MB";
  return null;
}

export async function uploadFoto(file) {
  const path = `${randomUUID()}.${TIPE[file.type]}`;
  const bucket = storage();
  const { error } = await bucket.upload(
    path,
    Buffer.from(await file.arrayBuffer()),
    { contentType: file.type },
  );
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}

export async function hapusFoto(url) {
  const path = url?.split(`/${BUCKET}/`)[1];
  if (!path) return;
  const { error } = await storage().remove([path]);
  // Gagal hapus file tidak membatalkan proses, cukup dicatat
  if (error) console.error("Gagal hapus foto:", error.message);
}

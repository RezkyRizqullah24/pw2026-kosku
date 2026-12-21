// src/lib/api-tagihan.js
import { NextResponse } from "next/server";
import { getSessionServer } from "./auth-helper";

export function galat(status, pesan) {
  return NextResponse.json({ error: pesan }, { status });
}

// Untuk API: mengembalikan { id, role } atau null jika belum login (tanpa redirect)
export async function ambilPengguna() {
  const session = await getSessionServer();
  if (!session) return null;
  return { id: session.user.id, role: session.user.role || "PENYEWA" };
}

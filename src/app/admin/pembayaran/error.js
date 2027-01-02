"use client";

import ErrorHalaman from "@/components/ErrorHalaman";

export default function Error({ error, reset }) {
  return (
    <ErrorHalaman error={error} reset={reset} judul="Gagal memuat pembayaran" />
  );
}

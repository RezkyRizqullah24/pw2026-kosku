"use client";

import { useActionState } from "react";
import { hapusKamar } from "@/app/admin/kamar/actions";

export default function TombolHapus({ id, nomor }) {
  const [state, action, proses] = useActionState(hapusKamar, {});

  function konfirmasi(e) {
    if (!window.confirm(`Yakin hapus kamar ${nomor}?`)) e.preventDefault();
  }

  return (
    <form
      action={action}
      onSubmit={konfirmasi}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <button
        disabled={proses}
        className="rounded-lg border border-red-700 px-3 py-1.5 text-sm font-semibold text-red-700 disabled:opacity-50"
      >
        Hapus
      </button>
      {state.pesan && (
        <span className="text-xs text-red-700">{state.pesan}</span>
      )}
    </form>
  );
}

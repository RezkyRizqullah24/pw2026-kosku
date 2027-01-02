// src/app/api/tagihan/laporan/route.js
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { prisma } from "@/lib/prisma";
import { galat, ambilPengguna } from "@/lib/api-tagihan";
import { sinkronTagihan } from "@/lib/tagihan";
import {
  formatRupiah,
  formatTanggal,
  LABEL_STATUS,
} from "@/lib/tagihan-helper";

export const runtime = "nodejs";

export async function GET(request) {
  const user = await ambilPengguna();
  if (!user) return galat(401, "Belum login");
  if (user.role !== "ADMIN")
    return galat(403, "Hanya Admin yang boleh mengunduh laporan");

  const { searchParams } = new URL(request.url);
  const cari = (searchParams.get("cari") || "").trim();
  const status = searchParams.get("status");
  if (status && !Object.keys(LABEL_STATUS).includes(status)) {
    return galat(400, "Status tidak valid");
  }

  await sinkronTagihan();

  const daftar = await prisma.tagihan.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(cari
        ? {
            OR: [
              { periode: { contains: cari, mode: "insensitive" } },
              {
                sewa: {
                  penyewa: { nama: { contains: cari, mode: "insensitive" } },
                },
              },
              {
                sewa: {
                  kamar: { nomor: { contains: cari, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    },
    include: { sewa: { include: { penyewa: true, kamar: true } } },
    orderBy: [{ jatuhTempo: "desc" }, { id: "desc" }],
  });

  const totalNominal = daftar.reduce((a, t) => a + t.jumlah, 0);
  const tunggakan = daftar
    .filter((t) => t.status === "BELUM_BAYAR" || t.status === "TERLAMBAT")
    .reduce((a, t) => a + t.jumlah, 0);
  const jumlahLunas = daftar.filter((t) => t.status === "LUNAS").length;

  const sekarang = new Date();
  const tanggalCetak = sekarang.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
  const tglFile = sekarang.toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });

  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(16);
  doc.text("Laporan Tagihan KosKu", 14, 16);
  doc.setFontSize(10);
  doc.text(`Dicetak: ${tanggalCetak}`, 14, 23);
  doc.text(
    `Filter: status ${status ? LABEL_STATUS[status] : "semua"}${cari ? `, pencarian "${cari}"` : ""}`,
    14,
    29,
  );
  doc.text(
    `Total tagihan: ${daftar.length}  |  Lunas: ${jumlahLunas}  |  Total nominal: ${formatRupiah(totalNominal)}  |  Tunggakan: ${formatRupiah(tunggakan)}`,
    14,
    35,
  );

  autoTable(doc, {
    startY: 41,
    head: [
      [
        "No",
        "Penyewa",
        "Kamar",
        "Periode",
        "Jenis",
        "Jumlah",
        "Jatuh Tempo",
        "Status",
      ],
    ],
    body: daftar.map((t, i) => [
      i + 1,
      t.sewa.penyewa.nama,
      t.sewa.kamar.nomor,
      t.periode,
      t.jenisTagihan,
      formatRupiah(t.jumlah),
      formatTanggal(t.jatuhTempo),
      LABEL_STATUS[t.status],
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [13, 148, 136] },
  });

  const buffer = Buffer.from(doc.output("arraybuffer"));
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="laporan-tagihan-${tglFile}.pdf"`,
    },
  });
}

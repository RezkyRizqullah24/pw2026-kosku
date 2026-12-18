import { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";

const prisma = new PrismaClient();

async function upsertAkun({ id, name, email, password, role }) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, role, emailVerified: true },
    create: {
      id,
      name,
      email,
      role,
      emailVerified: true,
    },
  });

  const hashedPassword = await hashPassword(password);

  await prisma.account.upsert({
    where: { id: `acc-${id}` },
    update: {
      accountId: user.id,
      providerId: "credential",
      password: hashedPassword,
    },
    create: {
      id: `acc-${id}`,
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password: hashedPassword,
    },
  });

  return user;
}

async function main() {
  // 1. Akun demo 3 role
  await upsertAkun({
    id: "seed-admin-001",
    name: "Admin KosKu",
    email: "admin@demo.id",
    password: "PasswordDemo123!",
    role: "ADMIN",
  });

  await upsertAkun({
    id: "seed-pengelola-001",
    name: "Pengelola KosKu",
    email: "pengelola@demo.id",
    password: "PasswordDemo123!",
    role: "PENGELOLA",
  });

  const penyewaUser = await upsertAkun({
    id: "seed-penyewa-001",
    name: "Budi Santoso",
    email: "penyewa@demo.id",
    password: "PasswordDemo123!",
    role: "PENYEWA",
  });

  // 2. Data fasilitas
  const daftarFasilitas = [
    "WiFi",
    "AC",
    "Kasur",
    "Lemari",
    "Meja Belajar",
    "Kamar Mandi Dalam",
    "Parkir Motor",
    "Dapur Bersama",
  ];

  for (const nama of daftarFasilitas) {
    await prisma.fasilitas.upsert({
      where: { nama },
      update: {},
      create: { nama },
    });
  }

  // 3. Minimal 10 kamar contoh beserta relasi fasilitas
  const daftarKamar = [
    {
      nomor: "A-101",
      hargaPerBulan: 1200000,
      nominalDeposit: 500000,
      status: "TERISI",
      fasilitas: ["WiFi", "AC", "Kasur", "Lemari", "Meja Belajar", "Kamar Mandi Dalam"],
    },
    {
      nomor: "A-102",
      hargaPerBulan: 1200000,
      nominalDeposit: 500000,
      status: "KOSONG",
      fasilitas: ["WiFi", "AC", "Kasur", "Lemari", "Meja Belajar", "Kamar Mandi Dalam"],
    },
    {
      nomor: "A-103",
      hargaPerBulan: 1100000,
      nominalDeposit: 500000,
      status: "KOSONG",
      fasilitas: ["WiFi", "AC", "Kasur", "Lemari", "Kamar Mandi Dalam"],
    },
    {
      nomor: "A-104",
      hargaPerBulan: 950000,
      nominalDeposit: 400000,
      status: "KOSONG",
      fasilitas: ["WiFi", "Kasur", "Lemari", "Meja Belajar", "Kamar Mandi Dalam"],
    },
    {
      nomor: "A-105",
      hargaPerBulan: 850000,
      nominalDeposit: 350000,
      status: "KOSONG",
      fasilitas: ["WiFi", "Kasur", "Lemari", "Parkir Motor"],
    },
    {
      nomor: "B-201",
      hargaPerBulan: 1350000,
      nominalDeposit: 600000,
      status: "KOSONG",
      fasilitas: ["WiFi", "AC", "Kasur", "Lemari", "Meja Belajar", "Kamar Mandi Dalam", "Parkir Motor"],
    },
    {
      nomor: "B-202",
      hargaPerBulan: 1300000,
      nominalDeposit: 600000,
      status: "KOSONG",
      fasilitas: ["WiFi", "AC", "Kasur", "Lemari", "Meja Belajar", "Kamar Mandi Dalam"],
    },
    {
      nomor: "B-203",
      hargaPerBulan: 1000000,
      nominalDeposit: 450000,
      status: "KOSONG",
      fasilitas: ["WiFi", "Kasur", "Lemari", "Meja Belajar", "Dapur Bersama"],
    },
    {
      nomor: "B-204",
      hargaPerBulan: 900000,
      nominalDeposit: 400000,
      status: "KOSONG",
      fasilitas: ["WiFi", "Kasur", "Lemari", "Parkir Motor", "Dapur Bersama"],
    },
    {
      nomor: "B-205",
      hargaPerBulan: 800000,
      nominalDeposit: 350000,
      status: "KOSONG",
      fasilitas: ["WiFi", "Kasur", "Lemari", "Dapur Bersama"],
    },
  ];

  for (const kamar of daftarKamar) {
    const relasiFasilitas = kamar.fasilitas.map((nama) => ({ nama }));

    await prisma.kamar.upsert({
      where: { nomor: kamar.nomor },
      update: {
        hargaPerBulan: kamar.hargaPerBulan,
        nominalDeposit: kamar.nominalDeposit,
        status: kamar.status,
        fasilitas: { set: relasiFasilitas },
      },
      create: {
        nomor: kamar.nomor,
        hargaPerBulan: kamar.hargaPerBulan,
        nominalDeposit: kamar.nominalDeposit,
        status: kamar.status,
        fasilitas: { connect: relasiFasilitas },
      },
    });
  }

  // 4. Profil penyewa demo sesuai struktur baru tanpa KTP
  const penyewaDemo = await prisma.penyewa.upsert({
    where: { userId: penyewaUser.id },
    update: {},
    create: {
      userId: penyewaUser.id,
      nama: "Budi Santoso",
      tanggalLahir: new Date("2003-05-14T00:00:00.000Z"),
      noHp: "081234567890",
      email: "penyewa@demo.id",
      alamatAsal: "Jl. Merdeka No. 12, Bandung",
      kontakDarurat: "081298765432 - Orang Tua",
      pekerjaan: "Mahasiswa",
    },
  });

  // 5. Satu contoh sewa aktif di kamar A-101 + tagihan
  const kamarA101 = await prisma.kamar.findUnique({
    where: { nomor: "A-101" },
  });

  const sewaAktif = await prisma.sewa.upsert({
    where: { noKontrak: "KTR-2026-001" },
    update: {},
    create: {
      penyewaId: penyewaDemo.id,
      kamarId: kamarA101.id,
      tglMasuk: new Date("2026-11-01T00:00:00.000Z"),
      durasiBulan: 6,
      noKontrak: "KTR-2026-001",
      tglKontrak: new Date("2026-11-01T00:00:00.000Z"),
      jumlahKunci: 2,
      beritaAcara: "Kondisi kamar baik, kasur, lemari, AC, dan lampu nyala normal.",
      status: "AKTIF",
    },
  });

  await prisma.tagihan.upsert({
    where: {
      sewaId_periode: {
        sewaId: sewaAktif.id,
        periode: "2026-11",
      },
    },
    update: {},
    create: {
      sewaId: sewaAktif.id,
      jenisTagihan: "AWAL",
      periode: "2026-11",
      jumlah: 1700000,
      jatuhTempo: new Date("2026-11-01T00:00:00.000Z"),
      status: "LUNAS",
    },
  });

  await prisma.tagihan.upsert({
    where: {
      sewaId_periode: {
        sewaId: sewaAktif.id,
        periode: "2026-12",
      },
    },
    update: {},
    create: {
      sewaId: sewaAktif.id,
      jenisTagihan: "BULANAN",
      periode: "2026-12",
      jumlah: 1200000,
      jatuhTempo: new Date("2026-12-20T00:00:00.000Z"),
      status: "BELUM_BAYAR",
    },
  });

  console.log("Seed selesai: 3 akun demo, 8 fasilitas, 10 kamar, 1 sewa aktif, dan 2 tagihan.");
}

main()
  .catch((e) => {
    console.error("Seed gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
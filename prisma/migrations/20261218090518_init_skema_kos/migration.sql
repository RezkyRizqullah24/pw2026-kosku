-- CreateEnum
CREATE TYPE "StatusKamar" AS ENUM ('KOSONG', 'DIPESAN', 'TERISI');

-- CreateEnum
CREATE TYPE "StatusSewa" AS ENUM ('MENGAJUKAN', 'DISETUJUI', 'DITOLAK', 'AKTIF', 'SELESAI', 'BATAL');

-- CreateEnum
CREATE TYPE "JenisTagihan" AS ENUM ('AWAL', 'BULANAN');

-- CreateEnum
CREATE TYPE "StatusTagihan" AS ENUM ('BELUM_BAYAR', 'MENUNGGU_VERIFIKASI', 'LUNAS', 'TERLAMBAT');

-- CreateEnum
CREATE TYPE "StatusVerifikasi" AS ENUM ('MENUNGGU', 'VALID', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusKeluhan" AS ENUM ('DIAJUKAN', 'DITOLAK', 'TEREKAP', 'DIPROSES', 'SELESAI');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "role" TEXT DEFAULT 'PENYEWA',

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penyewa" (
    "id" SERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tanggal_lahir" DATE NOT NULL,
    "no_hp" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "alamat_asal" TEXT NOT NULL,
    "kontak_darurat" TEXT NOT NULL,
    "pekerjaan" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penyewa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fasilitas" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "fasilitas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kamar" (
    "id" SERIAL NOT NULL,
    "nomor" TEXT NOT NULL,
    "harga_per_bulan" INTEGER NOT NULL,
    "nominal_deposit" INTEGER NOT NULL,
    "foto_url" TEXT,
    "status" "StatusKamar" NOT NULL DEFAULT 'KOSONG',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kamar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sewa" (
    "id" SERIAL NOT NULL,
    "penyewa_id" INTEGER NOT NULL,
    "kamar_id" INTEGER NOT NULL,
    "tgl_masuk" DATE NOT NULL,
    "durasi_bulan" INTEGER NOT NULL,
    "booking_expired_at" TIMESTAMP(3),
    "no_kontrak" TEXT,
    "tgl_kontrak" DATE,
    "jumlah_kunci" INTEGER,
    "berita_acara" TEXT,
    "tgl_keluar" DATE,
    "deposit_kembali" INTEGER,
    "status" "StatusSewa" NOT NULL DEFAULT 'MENGAJUKAN',
    "alasan_tolak" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sewa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tagihan" (
    "id" SERIAL NOT NULL,
    "sewa_id" INTEGER NOT NULL,
    "jenis_tagihan" "JenisTagihan" NOT NULL,
    "periode" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "jatuh_tempo" DATE NOT NULL,
    "status" "StatusTagihan" NOT NULL DEFAULT 'BELUM_BAYAR',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tagihan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" SERIAL NOT NULL,
    "tagihan_id" INTEGER NOT NULL,
    "tgl_bayar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bukti_transfer" TEXT NOT NULL,
    "status_verifikasi" "StatusVerifikasi" NOT NULL DEFAULT 'MENUNGGU',
    "catatan_tolak" TEXT,

    CONSTRAINT "pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "keluhan" (
    "id" SERIAL NOT NULL,
    "sewa_id" INTEGER NOT NULL,
    "kategori" TEXT NOT NULL,
    "isi" TEXT NOT NULL,
    "foto_keluhan" TEXT,
    "periode_rekap" TEXT,
    "status" "StatusKeluhan" NOT NULL DEFAULT 'DIAJUKAN',
    "catatan_perbaikan" TEXT,
    "ditangani_oleh" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "keluhan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_FasilitasToKamar" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_FasilitasToKamar_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "penyewa_user_id_key" ON "penyewa"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "fasilitas_nama_key" ON "fasilitas"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "kamar_nomor_key" ON "kamar"("nomor");

-- CreateIndex
CREATE UNIQUE INDEX "sewa_no_kontrak_key" ON "sewa"("no_kontrak");

-- CreateIndex
CREATE UNIQUE INDEX "tagihan_sewa_id_periode_key" ON "tagihan"("sewa_id", "periode");

-- CreateIndex
CREATE INDEX "_FasilitasToKamar_B_index" ON "_FasilitasToKamar"("B");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penyewa" ADD CONSTRAINT "penyewa_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sewa" ADD CONSTRAINT "sewa_penyewa_id_fkey" FOREIGN KEY ("penyewa_id") REFERENCES "penyewa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sewa" ADD CONSTRAINT "sewa_kamar_id_fkey" FOREIGN KEY ("kamar_id") REFERENCES "kamar"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tagihan" ADD CONSTRAINT "tagihan_sewa_id_fkey" FOREIGN KEY ("sewa_id") REFERENCES "sewa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_tagihan_id_fkey" FOREIGN KEY ("tagihan_id") REFERENCES "tagihan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keluhan" ADD CONSTRAINT "keluhan_sewa_id_fkey" FOREIGN KEY ("sewa_id") REFERENCES "sewa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "keluhan" ADD CONSTRAINT "keluhan_ditangani_oleh_fkey" FOREIGN KEY ("ditangani_oleh") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FasilitasToKamar" ADD CONSTRAINT "_FasilitasToKamar_A_fkey" FOREIGN KEY ("A") REFERENCES "fasilitas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FasilitasToKamar" ADD CONSTRAINT "_FasilitasToKamar_B_fkey" FOREIGN KEY ("B") REFERENCES "kamar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

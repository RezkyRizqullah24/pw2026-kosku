import { z } from "zod";

const angka = z.coerce
  .number({ message: "Harus berupa angka" })
  .int("Harus bilangan bulat");

export const kamarSchema = z.object({
  nomor: z.string().trim().min(1, "Nomor kamar wajib diisi"),
  hargaPerBulan: angka.positive("Harga harus lebih dari 0"),
  nominalDeposit: angka.min(0, "Deposit tidak boleh negatif"),
});

export const fasilitasSchema = z.object({
  nama: z.string().trim().min(1, "Nama fasilitas wajib diisi"),
});

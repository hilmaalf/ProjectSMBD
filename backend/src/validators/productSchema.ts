import { z } from 'zod';

export const createProductSchema = z.object({
  nama_barang: z
    .string('Nama barang wajib diisi')
    .trim()
    .min(2, 'Nama barang minimal 2 karakter')
    .max(100, 'Nama barang maksimal 100 karakter'),
  deskripsi_barang: z
    .string('Deskripsi wajib diisi')
    .trim()
    .min(1, 'Deskripsi wajib diisi')
    .max(150, 'Deskripsi maksimal 150 karakter'),
  harga_jual: z
    .number('Harga jual harus berupa angka')
    .int('Harga jual harus bilangan bulat')
    .min(1, 'Harga jual minimal Rp1')
    .max(9999999999, 'Harga jual terlalu besar'),
  stok: z
    .number('Stok harus berupa angka')
    .int('Stok harus bilangan bulat')
    .min(0, 'Stok tidak boleh negatif')
    .max(2147483647, 'Stok terlalu besar')
    .default(0),
});
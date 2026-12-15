import { z } from 'zod';

const CATEGORIES = ['styling', 'care', 'tools'] as const;
const ORDER_STATUSES = ['pending', 'selesai', 'dibatalkan'] as const;
const productImageSchema = z
  .string({ error: 'Foto produk wajib diisi' })
  .trim()
  .min(1, 'Foto produk wajib diisi')
  .max(900_000, 'Ukuran foto produk terlalu besar')
  .refine(
    (value) =>
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value) ||
      /^https?:\/\/\S+$/i.test(value) ||
      /^\/images\/products\/[^?#]+$/i.test(value),
    'Foto harus berupa upload gambar atau URL/path gambar yang valid'
  );

export const idParamSchema = z.object({
  id: z.guid('ID tidak valid'),
});

export const createProductSchema = z.object({
  nama_barang: z.string().trim().min(2, 'Nama produk minimal 2 karakter').max(150, 'Nama produk maksimal 150 karakter'),
  kategori: z.enum(CATEGORIES, 'Kategori harus styling, care, atau tools'),
  specs: z.string().trim().max(255).optional().default(''),
  deskripsi_barang: z.string().trim().max(1000).optional().default('Produk resmi Studio Cukur.'),
  harga_jual: z.coerce.number().int('Harga jual harus bilangan bulat').min(1, 'Harga jual minimal Rp 1'),
  stok: z.coerce.number().int('Stok harus bilangan bulat').min(0, 'Stok tidak boleh negatif'),
  satuan: z.string().trim().min(1).max(30).optional().default('Pcs'),
  image_url: productImageSchema,
  is_active: z.boolean().optional(),
  tersedia: z.boolean().optional(),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Minimal satu field harus diisi untuk diperbarui',
  });

export const createOrderSchema = z.object({
  product_id: z.guid('ID produk tidak valid'),
  qty: z.coerce.number().int('Jumlah harus bilangan bulat').min(1, 'Jumlah pesanan minimal 1'),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['all', ...ORDER_STATUSES]).default('all'),
  kategori: z.enum(['all', ...CATEGORIES]).default('all'),
  search: z.string().trim().max(100).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format startDate harus YYYY-MM-DD').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format endDate harus YYYY-MM-DD').optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, 'Status harus pending, selesai, atau dibatalkan'),
});

import { z } from 'zod';

export const idParamSchema = z.object({ id: z.guid('ID ulasan tidak valid') });

export const createReviewSchema = z
  .object({
    booking_id: z.guid('ID booking tidak valid').optional(),
    order_id: z.guid('ID pesanan produk tidak valid').optional(),
    rating: z.coerce.number().int('Rating harus bilangan bulat').min(1, 'Rating minimal 1').max(5, 'Rating maksimal 5'),
    tags: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
    komentar: z.string().trim().max(500, 'Komentar maksimal 500 karakter').default(''),
  })
  .refine((d) => Boolean(d.booking_id) !== Boolean(d.order_id), {
    message: 'Isi salah satu: booking_id atau order_id',
  });

export const reviewListQuerySchema = z.object({
  branch_id: z.guid('ID cabang tidak valid').optional(),
  barber_id: z.guid('ID kapster tidak valid').optional(),
});

export const replyReviewSchema = z.object({
  reply: z.string().trim().min(1, 'Balasan ulasan tidak boleh kosong').max(500, 'Balasan maksimal 500 karakter'),
});


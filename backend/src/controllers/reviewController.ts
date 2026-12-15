import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isUniqueError } from '../config/db';
import { createReviewSchema, idParamSchema, replyReviewSchema, reviewListQuerySchema } from '../validators/reviewSchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const REVIEW_SELECT = `
  SELECT r.review_id AS id,
         r.rating,
         r.tags AS tags_json,
         r.komentar,
         r.admin_reply,
         r.admin_reply_at,
         a.full_name AS admin_reply_by,
         r.created_at,
         u.full_name AS customer_name,
         b.cabang_id AS branch_id,
         CASE WHEN r.booking_id IS NULL THEN 'produk' ELSE 'layanan' END AS review_type,
         c.nama_cabang,
         k.nama_karyawan AS nama_kapster,
         COALESCE(t.nama_treatment, product.nama_barang) AS treatment
  FROM dbo.review r
  JOIN dbo.users u ON u.user_id = r.customer_id
  LEFT JOIN dbo.booking b ON b.booking_id = r.booking_id
  LEFT JOIN dbo.pesanan_order po ON po.order_id = r.order_id
  LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
  LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id
  LEFT JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
  OUTER APPLY (
    SELECT TOP 1 p.nama_barang
    FROM dbo.pesanan_order_item poi
    JOIN dbo.produk p ON p.produk_id = poi.product_id
    WHERE poi.order_id = po.order_id
    ORDER BY poi.item_id
  ) product
  LEFT JOIN dbo.admin a ON a.admin_id = r.admin_reply_by`;

export const listReviews = async (req: Request, res: Response): Promise<void> => {
  const query = reviewListQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ message: query.error.issues[0].message });
    return;
  }

  const filters: string[] = [];
  const params: unknown[] = [];
  if (query.data.branch_id) {
    params.push(query.data.branch_id);
    filters.push(`b.cabang_id = $${params.length}`);
  }
  if (query.data.barber_id) {
    params.push(query.data.barber_id);
    filters.push(`b.karyawan_id = $${params.length}`);
  }
  const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';

  try {
    const rows = (
      await pool.query(
        `${REVIEW_SELECT}
         ${where}
         ORDER BY r.created_at DESC, r.review_id DESC`,
        params
      )
    ).rows;
    const data = rows.map((row) => {
      const { tags_json, ...review } = row;
      const tags: unknown = JSON.parse(String(tags_json || '[]'));
      return { ...review, tags: Array.isArray(tags) ? tags.map(String) : [] };
    });
    const distribution: Record<string, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingTotal = 0;
    for (const review of data) {
      distribution[String(review.rating)] += 1;
      ratingTotal += review.rating;
    }

    res.json({
      data,
      summary: {
        total_reviews: data.length,
        average_rating: data.length > 0 ? ratingTotal / data.length : 0,
        distribution,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createReview = async (req: Request, res: Response): Promise<void> => {
  const body = createReviewSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  const reviewId = crypto.randomUUID();
  const user = req.user!;

  try {
    const result = await withTx(actorOf(req), async (client) => {
      const target = body.data.booking_id
        ? await client.query(
            'SELECT user_id AS customer_id, status FROM dbo.booking WHERE booking_id = $1',
            [body.data.booking_id]
          )
        : await client.query(
            'SELECT customer_id, status FROM dbo.pesanan_order WHERE order_id = $1',
            [body.data.order_id]
          );
      const row = target.rows[0];
      if (!row) return { error: 'not_found' as const };
      if (!row.customer_id || String(row.customer_id).toLowerCase() !== user.id.toLowerCase()) {
        return { error: 'forbidden' as const };
      }
      if (String(row.status).toLowerCase() !== 'selesai') {
        return { error: 'not_completed' as const };
      }

      await client.query(
        `INSERT INTO dbo.review (review_id, customer_id, booking_id, order_id, rating, tags, komentar)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          reviewId,
          user.id,
          body.data.booking_id ?? null,
          body.data.order_id ?? null,
          body.data.rating,
          JSON.stringify(body.data.tags),
          body.data.komentar,
        ]
      );
      return { data: { id: reviewId, rating: body.data.rating, tags: body.data.tags, komentar: body.data.komentar } };
    });

    if ('error' in result) {
      if (result.error === 'not_found') {
        res.status(404).json({ message: 'Booking atau pesanan tidak ditemukan' });
      } else if (result.error === 'forbidden') {
        res.status(403).json({ message: 'Ulasan hanya boleh dibuat untuk transaksi milik akun ini' });
      } else {
        res.status(409).json({ message: 'Ulasan hanya dapat diberikan setelah transaksi selesai' });
      }
      return;
    }
    res.status(201).json({ message: 'Ulasan berhasil dikirim', data: result.data });
  } catch (err) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Transaksi ini sudah memiliki ulasan' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const replyReview = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = replyReviewSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  try {
    const result = await withTx(actorOf(req), async (client) => {
      const updated = await client.query(
        `UPDATE dbo.review
         SET admin_reply = $2,
             admin_reply_by = $3,
             admin_reply_at = dbo.now_wib(),
             updated_at = dbo.now_wib()
         OUTPUT inserted.review_id AS id
         WHERE review_id = $1`,
        [id.data.id, body.data.reply, req.user!.id]
      );
      return updated.rows[0] ?? null;
    });
    if (!result) {
      res.status(404).json({ message: 'Ulasan tidak ditemukan' });
      return;
    }
    res.json({ message: 'Balasan ulasan berhasil disimpan', data: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

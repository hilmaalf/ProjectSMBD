import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { optionalAuth, requireRole } from '../middleware/auth';
import { listReviews, createReview, replyReview } from '../controllers/reviewController';

const router = Router();
const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak permintaan, coba lagi sebentar' },
});

/**
 * @openapi
 * /api/v1/reviews:
 *   get:
 *     summary: Lihat ulasan
 *     description: Daftar ulasan layanan dan pesanan produk beserta ringkasan rating.
 *     tags: [Reviews]
 *     parameters:
 *       - in: query
 *         name: branch_id
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: barber_id
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Daftar ulasan dan ringkasan rating
 *       400:
 *         description: Filter cabang atau kapster tidak valid
 */
router.get('/', publicLimiter, optionalAuth, listReviews);

/**
 * @openapi
 * /api/v1/reviews:
 *   post:
 *     summary: Buat ulasan
 *     description: Ulasan hanya dapat dibuat oleh pemilik booking atau pesanan yang telah selesai.
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rating]
 *             properties:
 *               booking_id: { type: string, format: uuid }
 *               order_id: { type: string, format: uuid }
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               tags: { type: array, items: { type: string } }
 *               komentar: { type: string, maxLength: 500 }
 *     responses:
 *       201:
 *         description: Ulasan berhasil disimpan
 *       401:
 *         description: Belum login
 *       403:
 *         description: Hanya User yang dapat membuat ulasan
 *       409:
 *         description: Transaksi belum selesai atau sudah diulas
 */
router.post('/', auth, requireRole('User'), createReview);

/**
 * @openapi
 * /api/v1/reviews/{id}/reply:
 *   patch:
 *     summary: Balas ulasan
 *     description: Memerlukan login sebagai Admin.
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       401:
 *         description: Belum login
 *       403:
 *         description: Hanya Admin yang dapat membalas ulasan
 *       404:
 *         description: Ulasan tidak ditemukan
 */
router.patch('/:id/reply', auth, requireRole('Admin'), replyReview);

export default router;


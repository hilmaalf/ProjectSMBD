import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { optionalAuth, requireRole } from '../middleware/auth';
import { listProducts, createProduct } from '../controllers/productController';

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
 * /api/v1/products:
 *   get:
 *     summary: Lihat katalog produk yang dijual (publik)
 *     description: >
 *       Tanpa token hanya tersedia (true atau false) yang tampil. Dengan token Admin atau SuperAdmin,
 *       jumlah stok ikut ditampilkan.
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Daftar produk
 */
router.get('/', publicLimiter, optionalAuth, listProducts);

/**
 * @openapi
 * /api/v1/products:
 *   post:
 *     summary: Tambah produk ke katalog (Admin, SuperAdmin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nama_barang, deskripsi_barang, harga_jual]
 *             properties:
 *               nama_barang:
 *                 type: string
 *                 example: Pomade Water Based
 *               deskripsi_barang:
 *                 type: string
 *                 example: Pomade 100 gram, mudah dibilas
 *               harga_jual:
 *                 type: integer
 *                 description: Rupiah
 *                 example: 65000
 *               stok:
 *                 type: integer
 *                 description: Default 0
 *                 example: 20
 *     responses:
 *       201:
 *         description: Produk berhasil ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 *       409:
 *         description: Nama produk sudah dipakai
 */
router.post('/', auth, requireRole('Admin', 'SuperAdmin'), createProduct);

export default router;
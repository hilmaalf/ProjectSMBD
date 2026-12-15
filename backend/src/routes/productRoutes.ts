import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { optionalAuth, requireRole } from '../middleware/auth';
import {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductOrder,
  listProductOrders,
  exportProductOrders,
  updateProductOrderStatus,
} from '../controllers/productController';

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
 *     summary: Daftar katalog produk (Publik)
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: all
 *         schema: { type: boolean }
 *         description: Tampilkan produk nonaktif juga (khusus Admin/SuperAdmin)
 *     responses:
 *       200:
 *         description: Daftar produk
 */
router.get('/', publicLimiter, optionalAuth, listProducts);

/**
 * @openapi
 * /api/v1/products/orders/export:
 *   get:
 *     summary: Ambil data pesanan produk untuk ekspor (Admin, SuperAdmin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [all, pending, selesai, dibatalkan], default: all }
 *       - in: query
 *         name: kategori
 *         schema: { type: string, enum: [all, styling, care, tools], default: all }
 *       - in: query
 *         name: search
 *         schema: { type: string, maxLength: 100 }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Daftar pesanan produk sesuai filter (JSON)
 *       400:
 *         description: Filter tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/orders/export', auth, requireRole('Admin', 'SuperAdmin'), exportProductOrders);

/**
 * @openapi
 * /api/v1/products/orders:
 *   get:
 *     summary: Rekap pesanan produk (Admin, SuperAdmin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [all, pending, selesai, dibatalkan], default: all }
 *       - in: query
 *         name: kategori
 *         schema: { type: string, enum: [all, styling, care, tools], default: all }
 *       - in: query
 *         name: search
 *         schema: { type: string, maxLength: 100 }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Pesanan dengan pagination dan ringkasan total
 *       400:
 *         description: Filter tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/orders', auth, requireRole('Admin', 'SuperAdmin'), listProductOrders);

/**
 * @openapi
 * /api/v1/products/orders:
 *   post:
 *     summary: Buat pesanan produk (Customer)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [product_id, qty]
 *             properties:
 *               product_id: { type: string, format: uuid }
 *               qty: { type: integer, minimum: 1, maximum: 99 }
 *     responses:
 *       201:
 *         description: Pesanan produk dibuat
 *       400:
 *         description: Input tidak valid atau jumlah di luar batas
 *       401:
 *         description: Belum login atau akun tidak aktif
 *       403:
 *         description: Bukan User
 *       404:
 *         description: Produk tidak ditemukan
 *       409:
 *         description: Produk nonaktif atau stok tidak mencukupi
 */
router.post('/orders', auth, requireRole('User'), createProductOrder);

/**
 * @openapi
 * /api/v1/products/orders/{id}/status:
 *   patch:
 *     summary: Ubah status pesanan produk (Admin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [pending, selesai, dibatalkan] }
 *     responses:
 *       200:
 *         description: Status pesanan diperbarui
 *       400:
 *         description: ID atau status tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Pesanan produk tidak ditemukan
 *       409:
 *         description: Status pesanan tidak dapat diperbarui
 */
router.patch('/orders/:id/status', auth, requireRole('Admin'), updateProductOrderStatus);

/**
 * @openapi
 * /api/v1/products:
 *   post:
 *     summary: Tambah produk baru (Admin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nama_barang, kategori, harga_jual, stok, image_url]
 *             properties:
 *               nama_barang: { type: string, minLength: 2, maxLength: 150 }
 *               kategori: { type: string, enum: [styling, care, tools] }
 *               deskripsi_barang: { type: string, maxLength: 1000 }
 *               harga_jual: { type: integer, minimum: 1 }
 *               stok: { type: integer, minimum: 0 }
 *               satuan: { type: string, maxLength: 30, default: Pcs }
 *               image_url: { type: string, description: Foto produk wajib diisi }
 *               is_active: { type: boolean }
 *     responses:
 *       201:
 *         description: Produk ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       409:
 *         description: Nama produk sudah terdaftar
 */
router.post('/', auth, requireRole('Admin'), createProduct);

/**
 * @openapi
 * /api/v1/products/{id}:
 *   patch:
 *     summary: Perbarui produk (Admin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               nama_barang: { type: string, minLength: 2, maxLength: 150 }
 *               kategori: { type: string, enum: [styling, care, tools] }
 *               deskripsi_barang: { type: string, maxLength: 1000 }
 *               harga_jual: { type: integer, minimum: 1 }
 *               stok: { type: integer, minimum: 0 }
 *               satuan: { type: string, maxLength: 30 }
 *               image_url: { type: string, description: Foto produk wajib diisi jika diperbarui }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Produk diperbarui
 *       400:
 *         description: ID atau input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Produk tidak ditemukan
 *       409:
 *         description: Nama produk sudah terdaftar
 */
router.patch('/:id', auth, requireRole('Admin'), updateProduct);

/**
 * @openapi
 * /api/v1/products/{id}:
 *   delete:
 *     summary: Hapus produk (Admin)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Produk dihapus
 *       400:
 *         description: ID tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Produk tidak ditemukan
 */
router.delete('/:id', auth, requireRole('Admin'), deleteProduct);

export default router;

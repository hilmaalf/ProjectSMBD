import { Router } from 'express';
import auth, { requireRole } from '../middleware/auth';
import {
  listResellers,
  createReseller,
  updateReseller,
  deleteReseller,
  listResellerOrders,
  createResellerOrder,
  updateResellerOrderStatus,
} from '../controllers/supplierResellerController';

const router = Router();
router.use(auth);

/**
 * @openapi
 * /api/v1/resellers/orders:
 *   get:
 *     summary: Daftar pesanan reseller (Admin, SuperAdmin)
 *     tags: [Resellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Maksimal 200 pesanan reseller terbaru
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/orders', requireRole('Admin', 'SuperAdmin'), listResellerOrders);

/**
 * @openapi
 * /api/v1/resellers/orders:
 *   post:
 *     summary: Buat pesanan reseller (Admin)
 *     tags: [Resellers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reseller_id, product_id, qty]
 *             properties:
 *               reseller_id: { type: string, format: uuid }
 *               product_id: { type: string, format: uuid }
 *               qty: { type: integer, minimum: 1, maximum: 10000 }
 *               harga_satuan: { type: integer, minimum: 0 }
 *               catatan: { type: string }
 *     responses:
 *       201:
 *         description: Pesanan reseller berhasil dibuat dan stok diperbarui
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Reseller atau produk tidak ditemukan
 *       409:
 *         description: Reseller nonaktif atau stok tidak mencukupi
 */
router.post('/orders', requireRole('Admin'), createResellerOrder);

/**
 * @openapi
 * /api/v1/resellers/orders/{id}/status:
 *   patch:
 *     summary: Ubah status pesanan reseller (Admin)
 *     tags: [Resellers]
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
 *         description: Status pesanan berhasil diperbarui
 *       400:
 *         description: ID atau status tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Pesanan tidak ditemukan
 *       409:
 *         description: Stok tidak mencukupi untuk mengaktifkan pesanan kembali
 */
router.patch('/orders/:id/status', requireRole('Admin'), updateResellerOrderStatus);

/**
 * @openapi
 * /api/v1/resellers:
 *   get:
 *     summary: Daftar reseller (Admin, SuperAdmin)
 *     tags: [Resellers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daftar reseller
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/', requireRole('Admin', 'SuperAdmin'), listResellers);

/**
 * @openapi
 * /api/v1/resellers:
 *   post:
 *     summary: Tambah reseller (Admin)
 *     tags: [Resellers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nama_reseller]
 *             properties:
 *               nama_reseller: { type: string, example: "Barbershop Mitra" }
 *               nama_toko: { type: string }
 *               no_whatsapp: { type: string }
 *               kota: { type: string }
 *               diskon_persen: { type: integer, minimum: 0, maximum: 90 }
 *     responses:
 *       201:
 *         description: Reseller berhasil ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 */
router.post('/', requireRole('Admin'), createReseller);

/**
 * @openapi
 * /api/v1/resellers/{id}:
 *   patch:
 *     summary: Perbarui reseller (Admin)
 *     description: Kirim hanya field yang ingin diubah.
 *     tags: [Resellers]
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
 *             properties:
 *               nama_reseller: { type: string }
 *               nama_toko: { type: string }
 *               no_whatsapp: { type: string }
 *               kota: { type: string }
 *               diskon_persen: { type: integer, minimum: 0, maximum: 90 }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Data reseller berhasil diperbarui
 *       400:
 *         description: ID atau input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Reseller tidak ditemukan
 */
router.patch('/:id', requireRole('Admin'), updateReseller);

/**
 * @openapi
 * /api/v1/resellers/{id}:
 *   delete:
 *     summary: Hapus reseller (Admin)
 *     tags: [Resellers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Reseller berhasil dihapus
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Reseller tidak ditemukan
 *       409:
 *         description: Reseller memiliki riwayat order
 */
router.delete('/:id', requireRole('Admin'), deleteReseller);

export default router;


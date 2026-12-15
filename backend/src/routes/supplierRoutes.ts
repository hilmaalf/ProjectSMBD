import { Router } from 'express';
import auth, { requireRole, requireOwner } from '../middleware/auth';
import {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  listRestocks,
  createRestock,
} from '../controllers/supplierResellerController';

const router = Router();
router.use(auth);

/**
 * @openapi
 * /api/v1/suppliers/restocks:
 *   get:
 *     summary: Daftar restok supplier (Admin, SuperAdmin)
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Maksimal 200 catatan restok terbaru
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/restocks', requireRole('Admin', 'SuperAdmin'), listRestocks);

/**
 * @openapi
 * /api/v1/suppliers/restocks:
 *   post:
 *     summary: Catat restok supplier (Admin)
 *     description: Isi product_id untuk restok produk atau inventaris_id untuk restok inventaris.
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [supplier_id, qty, harga_beli_satuan]
 *             anyOf:
 *               - required: [product_id]
 *               - required: [inventaris_id]
 *             properties:
 *               supplier_id: { type: string, format: uuid }
 *               product_id: { type: string, format: uuid }
 *               inventaris_id: { type: string, format: uuid }
 *               qty: { type: integer, minimum: 1, maximum: 10000 }
 *               harga_beli_satuan: { type: integer, minimum: 0 }
 *               catatan: { type: string }
 *     responses:
 *       201:
 *         description: Restok berhasil dicatat
 *       400:
 *         description: Input tidak valid atau target restok belum dipilih
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin
 *       404:
 *         description: Supplier atau barang tidak ditemukan
 *       409:
 *         description: Supplier nonaktif atau restok gagal dicatat
 */
router.post('/restocks', requireRole('Admin'), createRestock);

/**
 * @openapi
 * /api/v1/suppliers:
 *   get:
 *     summary: Daftar supplier (Admin, SuperAdmin)
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daftar supplier
 *       401:
 *         description: Belum login
 *       403:
 *         description: Bukan Admin atau SuperAdmin
 */
router.get('/', requireRole('Admin', 'SuperAdmin'), listSuppliers);

/**
 * @openapi
 * /api/v1/suppliers:
 *   post:
 *     summary: Tambah supplier (Owner Admin)
 *     description: Beberapa field metadata diterima untuk kompatibilitas, tetapi penyimpanan saat ini berfokus pada nama, nomor, email, dan alamat.
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nama_supplier]
 *             properties:
 *               nama_supplier: { type: string, example: "Supplier Alat Cukur" }
 *               kategori: { type: string, enum: [produk, inventaris], default: produk }
 *               kontak_pic: { type: string }
 *               no_whatsapp: { type: string }
 *               email: { type: string, format: email }
 *               alamat: { type: string }
 *               catatan: { type: string }
 *     responses:
 *       201:
 *         description: Supplier berhasil ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 */
router.post('/', requireOwner(), createSupplier);

/**
 * @openapi
 * /api/v1/suppliers/{id}:
 *   patch:
 *     summary: Perbarui supplier (Owner Admin)
 *     description: Kirim hanya field yang ingin diubah.
 *     tags: [Suppliers]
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
 *               nama_supplier: { type: string }
 *               kategori: { type: string, enum: [produk, inventaris] }
 *               kontak_pic: { type: string }
 *               no_whatsapp: { type: string }
 *               email: { type: string, format: email }
 *               alamat: { type: string }
 *               catatan: { type: string }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Supplier berhasil diperbarui
 *       400:
 *         description: ID atau input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Supplier tidak ditemukan
 */
router.patch('/:id', requireOwner(), updateSupplier);

/**
 * @openapi
 * /api/v1/suppliers/{id}:
 *   delete:
 *     summary: Hapus supplier (Owner Admin)
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Supplier berhasil dihapus
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Supplier tidak ditemukan
 *       409:
 *         description: Supplier memiliki riwayat restok
 */
router.delete('/:id', requireOwner(), deleteSupplier);

export default router;


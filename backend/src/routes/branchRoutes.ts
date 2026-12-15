import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { optionalAuth, requireOwner } from '../middleware/auth';
import { listBranches, createBranch, updateBranch, deleteBranch } from '../controllers/branchController';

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
 * /api/v1/branches:
 *   get:
 *     summary: Daftar cabang (publik)
 *     description: Pengunjung melihat cabang aktif. Admin dan SuperAdmin dapat memakai all=true untuk melihat semuanya.
 *     tags: [Branches]
 *     parameters:
 *       - in: query
 *         name: all
 *         schema: { type: boolean }
 *         description: Tampilkan cabang nonaktif juga (khusus Admin/SuperAdmin)
 *     responses:
 *       200:
 *         description: Daftar cabang
 */
router.get('/', publicLimiter, optionalAuth, listBranches);

/**
 * @openapi
 * /api/v1/branches:
 *   post:
 *     summary: Tambah cabang (Owner Admin)
 *     tags: [Branches]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [kode_cabang, nama_cabang, alamat, kota]
 *             properties:
 *               kode_cabang: { type: string, example: "CABANG-02" }
 *               nama_cabang: { type: string, example: "Studio Cukur Bandung" }
 *               tipe: { type: string, enum: [Pusat, Cabang, Franchise], default: Cabang }
 *               alamat: { type: string }
 *               kota: { type: string }
 *               no_whatsapp: { type: string }
 *               foto_url: { type: string }
 *               maps_url: { type: string }
 *               jam_buka: { type: string, example: "08:00" }
 *               jam_tutup: { type: string, example: "20:00" }
 *               jumlah_blok_waktu: { type: integer, minimum: 1, maximum: 24 }
 *               hari_operasional: { type: string, example: "1,2,3,4,5,6" }
 *     responses:
 *       201:
 *         description: Cabang berhasil ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       409:
 *         description: Nama cabang sudah digunakan
 */
router.post('/', auth, requireOwner(), createBranch);

/**
 * @openapi
 * /api/v1/branches/{id}:
 *   patch:
 *     summary: Perbarui cabang (Owner Admin)
 *     description: Kirim hanya field yang ingin diubah.
 *     tags: [Branches]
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
 *               nama_cabang: { type: string }
 *               tipe: { type: string, enum: [Pusat, Cabang, Franchise] }
 *               alamat: { type: string }
 *               kota: { type: string }
 *               no_whatsapp: { type: string }
 *               foto_url: { type: string }
 *               maps_url: { type: string }
 *               jam_buka: { type: string, example: "08:00" }
 *               jam_tutup: { type: string, example: "20:00" }
 *               jumlah_blok_waktu: { type: integer, minimum: 1, maximum: 24 }
 *               hari_operasional: { type: string, example: "1,2,3,4,5,6" }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Cabang berhasil diperbarui
 *       400:
 *         description: ID atau input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Cabang tidak ditemukan
 *       409:
 *         description: Nama cabang sudah digunakan
 */
router.patch('/:id', auth, requireOwner(), updateBranch);

/**
 * @openapi
 * /api/v1/branches/{id}:
 *   delete:
 *     summary: Hapus cabang (Owner Admin)
 *     tags: [Branches]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Cabang berhasil dihapus
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Cabang tidak ditemukan
 *       409:
 *         description: Cabang pusat atau masih memiliki data terkait
 */
router.delete('/:id', auth, requireOwner(), deleteBranch);

export default router;


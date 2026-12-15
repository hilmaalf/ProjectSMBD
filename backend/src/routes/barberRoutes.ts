import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import auth, { optionalAuth, requireOwner } from '../middleware/auth';
import { listBarbers, createBarber, updateBarber, deleteBarber } from '../controllers/barberController';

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
 * /api/v1/barbers:
 *   get:
 *     summary: Daftar kapster (publik)
 *     description: Secara default hanya kapster aktif yang tampil. Admin dan SuperAdmin dapat memakai all=true.
 *     tags: [Barbers]
 *     parameters:
 *       - in: query
 *         name: all
 *         schema: { type: boolean }
 *         description: Tampilkan kapster nonaktif juga (khusus Admin/SuperAdmin)
 *       - in: query
 *         name: branch_id
 *         schema: { type: string, format: uuid }
 *         description: Filter berdasarkan cabang
 *     responses:
 *       200:
 *         description: Daftar kapster
 *       400:
 *         description: branch_id tidak valid
 */
router.get('/', publicLimiter, optionalAuth, listBarbers);

/**
 * @openapi
 * /api/v1/barbers:
 *   post:
 *     summary: Tambah kapster (Owner Admin)
 *     tags: [Barbers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [branch_id, nama_kapster]
 *             properties:
 *               branch_id: { type: string, format: uuid }
 *               nama_kapster: { type: string, example: "Budi" }
 *               spesialisasi: { type: string, example: "Fade & Classic Cut" }
 *               no_whatsapp: { type: string }
 *               pengalaman_tahun: { type: integer, minimum: 0, maximum: 50 }
 *               bio: { type: string }
 *     responses:
 *       201:
 *         description: Kapster berhasil ditambahkan
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Cabang tidak ditemukan
 */
router.post('/', auth, requireOwner(), createBarber);

/**
 * @openapi
 * /api/v1/barbers/{id}:
 *   patch:
 *     summary: Perbarui data kapster (Owner Admin)
 *     description: Kirim hanya field yang ingin diubah.
 *     tags: [Barbers]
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
 *               branch_id: { type: string, format: uuid }
 *               nama_kapster: { type: string }
 *               spesialisasi: { type: string }
 *               no_whatsapp: { type: string }
 *               pengalaman_tahun: { type: integer, minimum: 0, maximum: 50 }
 *               bio: { type: string }
 *               is_active: { type: boolean }
 *     responses:
 *       200:
 *         description: Data kapster berhasil diperbarui
 *       400:
 *         description: ID atau input tidak valid
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Kapster atau cabang tidak ditemukan
 */
router.patch('/:id', auth, requireOwner(), updateBarber);

/**
 * @openapi
 * /api/v1/barbers/{id}:
 *   delete:
 *     summary: Hapus kapster (Owner Admin)
 *     tags: [Barbers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Kapster berhasil dihapus
 *       401:
 *         description: Belum login
 *       403:
 *         description: Memerlukan akun Owner Admin
 *       404:
 *         description: Kapster tidak ditemukan
 *       409:
 *         description: Kapster masih memiliki riwayat antrean
 */
router.delete('/:id', auth, requireOwner(), deleteBarber);

export default router;


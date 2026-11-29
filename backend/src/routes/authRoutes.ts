import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login, logout, forgotPassword, resetPassword } from '../controllers/authController';
import auth from '../middleware/auth';

const router = Router();

// Maksimal 10 percobaan register per jam per IP
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan, coba lagi nanti' },
});

// Maksimal 20 percobaan login per 15 menit per IP (di luar kunci akun 3x gagal)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan, coba lagi nanti' },
});

/**
 * @openapi
 * /api/v1/auth/register:
 *   post:
 *     summary: Daftar akun customer
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [full_name, email, no_whatsapp, password, confirmPassword, turnstileToken]
 *             properties:
 *               full_name:
 *                 type: string
 *                 example: Budi Santoso
 *               email:
 *                 type: string
 *                 example: budi@test.com
 *               no_whatsapp:
 *                 type: string
 *                 example: "081234567890"
 *               password:
 *                 type: string
 *                 example: rahasia123
 *               confirmPassword:
 *                 type: string
 *                 example: rahasia123
 *               turnstileToken:
 *                 type: string
 *                 example: XXXX.DUMMY.TOKEN.XXXX
 *     responses:
 *       201:
 *         description: Akun berhasil dibuat
 *       400:
 *         description: Input tidak valid atau captcha gagal
 *       409:
 *         description: Email atau nomor WhatsApp sudah terdaftar
 *       429:
 *         description: Terlalu banyak percobaan
 */
router.post('/register', registerLimiter, register);

/**
 * @openapi
 * /api/v1/auth/login:
 *   post:
 *     summary: Login customer, admin, dan superadmin
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: budi@test.com
 *               password:
 *                 type: string
 *                 example: rahasia
 *               remember_me:
 *                 type: boolean
 *                 description: Ingat saya. Customer 30 hari, admin dan superadmin 7 hari. Default false (1 jam).
 *                 example: false
 *     responses:
 *       200:
 *         description: Login berhasil, mengembalikan token JWT
 *       400:
 *         description: Input tidak valid
 *       401:
 *         description: Email atau password salah
 *       429:
 *         description: Akun terkunci sementara (3x gagal) atau terlalu banyak percobaan
 */
router.post('/login', loginLimiter, login);

/**
 * @openapi
 * /api/v1/auth/logout:
 *   post:
 *     summary: Logout (frontend membuang token)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout berhasil
 *       401:
 *         description: Token tidak ada atau tidak valid
 */
router.post('/logout', auth, logout);

// Maksimal 5 permintaan lupa password per jam per IP
const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan, coba lagi nanti' },
});

// Maksimal 10 percobaan reset password per 15 menit per IP
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan, coba lagi nanti' },
});

/**
 * @openapi
 * /api/v1/auth/forgot-password:
 *   post:
 *     summary: Kirim tautan reset password ke email customer
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 example: budi@dummy.test
 *     responses:
 *       200:
 *         description: Selalu sama, baik email terdaftar maupun tidak
 *       400:
 *         description: Format email tidak valid
 *       429:
 *         description: Terlalu banyak percobaan
 */
router.post('/forgot-password', forgotLimiter, forgotPassword);

/**
 * @openapi
 * /api/v1/auth/reset-password:
 *   post:
 *     summary: Reset password lewat token dari email
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password, confirmPassword]
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token dari tautan reset (64 karakter)
 *               password:
 *                 type: string
 *                 example: passwordBaru123
 *               confirmPassword:
 *                 type: string
 *                 example: passwordBaru123
 *     responses:
 *       200:
 *         description: Password berhasil diubah
 *       400:
 *         description: Input tidak valid, atau tautan salah atau kedaluwarsa
 *       429:
 *         description: Terlalu banyak percobaan
 */
router.post('/reset-password', resetLimiter, resetPassword);

export default router;
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import pool, { withTx } from '../config/db';
import { Role } from '../middleware/auth';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/authSchema';
import { verifyTurnstile } from '../services/turnstile';
import { emailDomainExists } from '../services/emailDomain';
import { sendResetEmail } from '../services/mailer';
import { buatTokenReset, sha256, OWNER_COLUMN, ResetOwner } from '../services/resetToken';

const BCRYPT_ROUNDS = 12;
// Lama login kalau "ingat saya" dicentang. Tanpa itu, lamanya mengikuti JWT_EXPIRES_IN di .env
const REMEMBER_CUSTOMER_EXPIRES = '30d';
const REMEMBER_STAFF_EXPIRES = '7d'; // Admin dan SuperAdmin dibuat lebih pendek karena lebih sensitif

export const register = async (req: Request, res: Response): Promise<void> => {
  // 1. Validasi dulu (murah), supaya salah ketik tidak menghabiskan token captcha
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0].message,
      errors: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }
  const { full_name, email, no_whatsapp, password, turnstileToken } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    if (!(await emailDomainExists(email))) {
      res.status(400).json({ message: 'Domain email tidak ditemukan, gunakan email yang aktif' });
      return;
    }
    // 2. Verifikasi Cloudflare Turnstile
    const human = await verifyTurnstile(turnstileToken, ip);
    if (!human) {
      res.status(400).json({ message: 'Verifikasi captcha gagal, silakan coba lagi' });
      return;
    }

    // 3. Hash password lalu simpan
    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = await withTx({ role: 'Guest', email, ip }, async (client) => {
      const r = await client.query(
        `INSERT INTO users (full_name, email, no_whatsapp, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING user_id, full_name, email, no_whatsapp`,
        [full_name, email, no_whatsapp, password_hash]
      );
      return r.rows[0];
    });

    res.status(201).json({ message: 'Akun berhasil dibuat, silakan login', data: user });
  } catch (err: any) {
    if (err?.code === '23505') {
      // unique violation
      const msg = String(err.constraint).includes('whatsapp')
        ? 'Nomor WhatsApp sudah terdaftar'
        : 'Email sudah terdaftar';
      res.status(409).json({ message: msg });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// ---------------------------------------------------------------------
// LOGIN (customer, admin, superadmin lewat satu endpoint)
// ---------------------------------------------------------------------
const MAX_FAILED = 3;
const GENERIC_MSG = 'Email atau password salah';

// Dipakai saat email tidak ditemukan, supaya waktu respons tetap sama
const DUMMY_HASH = bcrypt.hashSync('password-pura-pura', BCRYPT_ROUNDS);

interface Account {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_active: boolean;
  source: 'super_admin' | 'admin' | 'users';
}

// Urutan prioritas jika satu email ada di lebih dari satu tabel
const FIND_ACCOUNT_SQL = `
  SELECT * FROM (
    SELECT super_admin_id AS id, full_name, email, password_hash, role, is_active, 'super_admin' AS source, 1 AS prio FROM super_admin
    UNION ALL
    SELECT admin_id, full_name, email, password_hash, role, is_active, 'admin', 2 FROM admin
    UNION ALL
    SELECT user_id, full_name, email, password_hash, role, is_active, 'users', 3 FROM users
  ) a
  WHERE a.email = $1
  ORDER BY a.prio
  LIMIT 1`;

const UPDATE_LAST_LOGIN_SQL: Record<Account['source'], string> = {
  super_admin: 'UPDATE super_admin SET last_login = now_wib() WHERE super_admin_id = $1',
  admin: 'UPDATE admin SET last_login = now_wib() WHERE admin_id = $1',
  users: 'UPDATE users SET last_login = now_wib() WHERE user_id = $1',
};

// Mencatat gagal login. Gagal ke-3 mengunci 15 menit. Hitungan mulai dari 1
// lagi kalau kunci sebelumnya sudah lewat.
const RECORD_FAILURE_SQL = `
  INSERT INTO login_attempts (email, hasil_login, jumlah_gagal, rentang_terkunci)
  VALUES ($1, 'Gagal', 1, NULL)
  ON CONFLICT (email) DO UPDATE SET
    hasil_login = 'Gagal',
    jumlah_gagal = CASE
      WHEN login_attempts.rentang_terkunci IS NOT NULL AND login_attempts.rentang_terkunci <= now_wib() THEN 1
      ELSE login_attempts.jumlah_gagal + 1 END,
    rentang_terkunci = CASE
      WHEN (CASE
              WHEN login_attempts.rentang_terkunci IS NOT NULL AND login_attempts.rentang_terkunci <= now_wib() THEN 1
              ELSE login_attempts.jumlah_gagal + 1 END) >= $2
      THEN now_wib() + INTERVAL '15 minutes'
      ELSE NULL END,
    waktu_percobaan = now_wib()
  RETURNING (rentang_terkunci IS NOT NULL) AS terkunci`;

const RESET_ATTEMPTS_SQL = `
  INSERT INTO login_attempts (email, hasil_login, jumlah_gagal, rentang_terkunci)
  VALUES ($1, 'Berhasil', 0, NULL)
  ON CONFLICT (email) DO UPDATE SET
    hasil_login = 'Berhasil', jumlah_gagal = 0, rentang_terkunci = NULL, waktu_percobaan = now_wib()`;

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0].message });
    return;
  }
  const { email, password, remember_me } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    // 1. Masih terkunci?
    const lock = await pool.query(
      `SELECT CEIL(EXTRACT(EPOCH FROM (rentang_terkunci - now_wib())) / 60)::int AS sisa
       FROM login_attempts WHERE email = $1 AND rentang_terkunci > now_wib()`,
      [email]
    );
    if (lock.rows.length > 0) {
      res.status(429).json({ message: `Terlalu banyak percobaan gagal. Coba lagi dalam ${lock.rows[0].sisa} menit` });
      return;
    }

    // 2. Cari akun dan cocokkan password (bcrypt tetap dijalankan walau akun tidak ada)
    const account = (await pool.query<Account>(FIND_ACCOUNT_SQL, [email])).rows[0];
    const match = await bcrypt.compare(password, account?.password_hash ?? DUMMY_HASH);

    if (!account || !match || !account.is_active) {
      const r = await withTx({ role: 'Guest', email, ip }, (c) => c.query(RECORD_FAILURE_SQL, [email, MAX_FAILED]));
      if (r.rows[0].terkunci) {
        res.status(429).json({ message: 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit' });
      } else {
        res.status(401).json({ message: GENERIC_MSG });
      }
      return;
    }

    // 3. Berhasil: reset hitungan gagal, catat last_login
    await withTx({ id: account.id, role: account.role, email: account.email, ip }, async (c) => {
      await c.query(RESET_ATTEMPTS_SQL, [email]);
      await c.query(UPDATE_LAST_LOGIN_SQL[account.source], [account.id]);
    });

    // 4. Terbitkan JWT (role diambil dari database, bukan dari request)
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET belum diisi di .env');

    // Lama token: standar dari .env, atau lebih panjang kalau "ingat saya" dicentang
    const rememberExpires = account.role === 'User' ? REMEMBER_CUSTOMER_EXPIRES : REMEMBER_STAFF_EXPIRES;
    const expiresIn = (remember_me ? rememberExpires : process.env.JWT_EXPIRES_IN || '1h') as SignOptions['expiresIn'];

    const token = jwt.sign({ id: account.id, email: account.email, role: account.role }, secret, {
      algorithm: 'HS256',
      expiresIn,
    });
    const { exp } = jwt.decode(token) as { exp: number };

    res.json({
      message: 'Login berhasil',
      token,
      expires_at: new Date(exp * 1000).toISOString(),
      user: { id: account.id, full_name: account.full_name, email: account.email, role: account.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// ---------------------------------------------------------------------
// LOGOUT: token dibuang oleh frontend, backend hanya mencatat audit
// ---------------------------------------------------------------------
export const logout = async (req: Request, res: Response): Promise<void> => {
  const u = req.user!;
  try {
    await pool.query(
      `INSERT INTO audit_logs (actor_id, actor_role, actor_email, action_type, resource_type, ip_address)
       VALUES ($1, $2, $3, 'LOGOUT', 'auth', $4)`,
      [u.id, u.role, u.email, req.ip ?? '0.0.0.0']
    );
  } catch (err) {
    console.error('Gagal mencatat audit logout:', err); // jangan gagalkan logout
  }
  res.json({ message: 'Logout berhasil' });
};

// ---------------------------------------------------------------------
// LUPA PASSWORD (customer dan admin) dan RESET PASSWORD
// ---------------------------------------------------------------------
const RESET_INVALID_MSG = 'Tautan reset tidak valid atau sudah kedaluwarsa';
const RESET_MENIT = 30;

// Urutan sama dengan login: kalau satu email ada di dua tabel, admin didahulukan
const FIND_RESET_ACCOUNT_SQL = `
  SELECT id, role FROM (
    SELECT admin_id AS id, 'Admin' AS role, 1 AS prio FROM admin WHERE email = $1 AND is_active
    UNION ALL
    SELECT user_id, 'User', 2 FROM users WHERE email = $1 AND is_active
  ) a
  ORDER BY prio
  LIMIT 1`;

// Tabel dan kolom kunci tempat password disimpan, per jenis akun (nilai tetap)
const ACCOUNT_TABLE: Record<ResetOwner, { tabel: string; pk: string }> = {
  User: { tabel: 'users', pk: 'user_id' },
  Admin: { tabel: 'admin', pk: 'admin_id' },
};

// Mengenali pemilik token (admin atau customer) dan memastikan akunnya masih aktif
const FIND_RESET_SQL = `
  SELECT pr.reset_id,
         CASE WHEN pr.admin_id IS NOT NULL THEN 'Admin' ELSE 'User' END AS role,
         COALESCE(pr.admin_id, pr.user_id) AS id,
         COALESCE(a.email, u.email) AS email
  FROM password_resets pr
  LEFT JOIN admin a ON a.admin_id = pr.admin_id AND a.is_active
  LEFT JOIN users u ON u.user_id = pr.user_id AND u.is_active
  WHERE pr.token_hash = $1 AND pr.used_at IS NULL AND pr.expires_at > now_wib()
    AND (a.admin_id IS NOT NULL OR u.user_id IS NOT NULL)`;

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0].message });
    return;
  }
  const { email } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    const acc = (await pool.query<{ id: string; role: ResetOwner }>(FIND_RESET_ACCOUNT_SQL, [email])).rows[0];

    if (acc) {
      const token = await withTx({ id: acc.id, role: acc.role, email, ip }, (c) =>
        buatTokenReset(c, acc.role, acc.id, RESET_MENIT)
      );

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      sendResetEmail(email, `${frontendUrl}/reset-password?token=${token}`).catch((err) =>
        console.error('Gagal mengirim email reset:', err)
      );
    }

    res.json({ message: 'Jika email terdaftar, tautan reset password telah dikirim' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0].message });
    return;
  }
  const { token, password } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    const found = await pool.query<{ reset_id: string; role: ResetOwner; id: string; email: string }>(
      FIND_RESET_SQL,
      [sha256(token)]
    );
    if (found.rows.length === 0) {
      res.status(400).json({ message: RESET_INVALID_MSG });
      return;
    }
    const { reset_id, role, id, email } = found.rows[0];
    const { tabel, pk } = ACCOUNT_TABLE[role];
    const kolom = OWNER_COLUMN[role];
    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const ok = await withTx({ id, role, email, ip }, async (c) => {
      // klaim token secara atomik: hanya satu request yang bisa berhasil
      const claim = await c.query(
        `UPDATE password_resets SET used_at = now_wib()
         WHERE reset_id = $1 AND used_at IS NULL AND expires_at > now_wib() RETURNING reset_id`,
        [reset_id]
      );
      if (claim.rows.length === 0) return false;

      await c.query(`UPDATE ${tabel} SET password_hash = $2 WHERE ${pk} = $1`, [id, password_hash]);
      await c.query(`UPDATE password_resets SET used_at = now_wib() WHERE ${kolom} = $1 AND used_at IS NULL`, [id]);
      await c.query('UPDATE login_attempts SET jumlah_gagal = 0, rentang_terkunci = NULL WHERE email = $1', [email]);
      return true;
    });

    if (!ok) {
      res.status(400).json({ message: RESET_INVALID_MSG });
      return;
    }
    res.json({ message: 'Password berhasil diubah, silakan login' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

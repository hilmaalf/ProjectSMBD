import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt, { SignOptions } from 'jsonwebtoken';
import pool, { withTx, isUniqueError, errorText } from '../config/db';
import { Role } from '../middleware/auth';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/authSchema';
import { verifyTurnstile } from '../services/turnstile';
import { emailDomainExists } from '../services/emailDomain';
import { sendResetEmail } from '../services/mailer';
import { buatTokenReset, sha256, OWNER_COLUMN, ResetOwner } from '../services/resetToken';
import { setSessionCookie, clearSessionCookie } from '../config/cookie';

const BCRYPT_ROUNDS = 12;
const REMEMBER_EXPIRES = '3d';
const DEFAULT_EXPIRES = '30m';

export const register = async (req: Request, res: Response): Promise<void> => {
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
    const human = await verifyTurnstile(turnstileToken, ip);
    if (!human) {
      res.status(400).json({ message: 'Verifikasi captcha gagal, silakan coba lagi' });
      return;
    }

    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const newId = crypto.randomUUID();

    const user = await withTx({ role: 'Guest', email, ip }, async (client) => {
      await client.query(
        `INSERT INTO dbo.users (user_id, full_name, email, no_whatsapp, password_hash)
         VALUES ($1, $2, $3, $4, $5)`,
        [newId, full_name, email, no_whatsapp, password_hash]
      );
      const r = await client.query(
        'SELECT user_id, full_name, email, no_whatsapp FROM dbo.users WHERE user_id = $1',
        [newId]
      );
      return r.rows[0];
    });

    res.status(201).json({ message: 'Akun berhasil dibuat, silakan login', data: user });
  } catch (err: any) {
    if (isUniqueError(err)) {
      const msg = errorText(err).toLowerCase().includes('whatsapp')
        ? 'Nomor WhatsApp sudah terdaftar'
        : 'Email sudah terdaftar';
      res.status(409).json({ message: msg });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const MAX_FAILED = 5;
const MAX_FAILED_PER_EMAIL = 30;
const GENERIC_MSG = 'Email atau password salah';
const DUMMY_HASH = bcrypt.hashSync('password-pura-pura', BCRYPT_ROUNDS);

interface Account {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_active: boolean;
  is_owner: boolean;
  source: 'super_admin' | 'admin' | 'users';
  branch_id?: string | null;
}

const FIND_ACCOUNT_SQL = `
  SELECT TOP 1 * FROM (
    SELECT super_admin_id AS id, full_name, email, password_hash, role, is_active,
           CAST(0 AS BIT) AS is_owner, 'super_admin' AS source, CAST(NULL AS UNIQUEIDENTIFIER) AS branch_id, 1 AS prio
    FROM dbo.super_admin
    UNION ALL
    SELECT admin_id, full_name, email, password_hash, role, is_active,
           COALESCE(is_owner, CAST(0 AS BIT)) AS is_owner, 'admin', cabang_id, 2
    FROM dbo.admin
    UNION ALL
    SELECT user_id, full_name, email, password_hash, role, is_active,
           CAST(0 AS BIT) AS is_owner, 'users', CAST(NULL AS UNIQUEIDENTIFIER), 3
    FROM dbo.users
  ) a
  WHERE a.email = $1
  ORDER BY a.prio`;

const UPDATE_LAST_LOGIN_SQL: Record<Account['source'], string> = {
  super_admin: 'UPDATE dbo.super_admin SET last_login = dbo.now_wib() WHERE super_admin_id = $1',
  admin: 'UPDATE dbo.admin SET last_login = dbo.now_wib() WHERE admin_id = $1',
  users: 'UPDATE dbo.users SET last_login = dbo.now_wib() WHERE user_id = $1',
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0].message });
    return;
  }
  const { email, password, remember_me, turnstileToken } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      res.status(400).json({ message: 'Verifikasi captcha gagal, silakan coba lagi' });
      return;
    }

    const lock = (await pool.query('SELECT * FROM dbo.fn_is_login_locked($1, $2)', [email, ip])).rows[0];
    if (lock?.sisa_menit) {
      res.status(429).json({ message: `Terlalu banyak percobaan gagal. Coba lagi dalam ${lock.sisa_menit} menit` });
      return;
    }
    if ((lock?.gagal_email ?? 0) >= MAX_FAILED_PER_EMAIL) {
      res.status(429).json({ message: 'Terlalu banyak percobaan untuk akun ini. Coba lagi beberapa menit lagi' });
      return;
    }

    const account = (await pool.query<Account>(FIND_ACCOUNT_SQL, [email])).rows[0];
    const match = await bcrypt.compare(password, account?.password_hash ?? DUMMY_HASH);

    if (!account || !match || !account.is_active) {
      const r = await withTx({ role: 'Guest', email, ip }, (c) =>
        c.query(
          'EXEC dbo.sp_record_login_attempt @email = $1, @ip_address = $2, @berhasil = 0, @max_failed = $3',
          [email, ip, MAX_FAILED]
        )
      );
      if (r.rows[0]?.terkunci) {
        res.status(429).json({ message: 'Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit' });
      } else if (!account) {
        res.status(404).json({ message: 'Akun belum terdaftar' });
      } else if (!account.is_active) {
        res.status(403).json({ message: 'Akun tidak aktif' });
      } else {
        res.status(401).json({ message: GENERIC_MSG });
      }
      return;
    }

    await withTx({ id: account.id, role: account.role, email: account.email, ip }, async (c) => {
      await c.query(
        'EXEC dbo.sp_record_login_attempt @email = $1, @ip_address = $2, @berhasil = 1, @max_failed = $3',
        [email, ip, MAX_FAILED]
      );
      await c.query(UPDATE_LAST_LOGIN_SQL[account.source], [account.id]);
    });

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET belum diisi di .env');

    const defaultExpires = process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES;
    const expiresIn = (remember_me ? REMEMBER_EXPIRES : defaultExpires) as SignOptions['expiresIn'];

    const token = jwt.sign({ id: account.id, email: account.email, role: account.role }, secret, {
      algorithm: 'HS256',
      expiresIn,
    });
    const { exp } = jwt.decode(token) as { exp: number };

    setSessionCookie(res, token, remember_me ? exp * 1000 - Date.now() : undefined);

    res.json({
      message: 'Login berhasil',
      expires_at: new Date(exp * 1000).toISOString(),
      user: {
        id: account.id,
        full_name: account.full_name,
        email: account.email,
        role: account.role,
        is_owner: Boolean(account.is_owner),
        branch_id: account.branch_id ?? null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  const u = req.user;
  if (u) {
    try {
      await pool.query(
        `INSERT INTO dbo.audit_log (actor_id, actor_role, email, action, resource_type, ip_address)
         VALUES ($1, $2, $3, 'LOGOUT', 'auth', $4)`,
        [u.id, u.role, u.email, req.ip ?? '0.0.0.0']
      );
    } catch (err) {
      console.error('Gagal mencatat audit logout:', err);
    }
  }
  clearSessionCookie(res);
  res.json({ message: 'Logout berhasil' });
};

const NAME_SQL: Record<Role, string> = {
  SuperAdmin:
    'SELECT full_name, CAST(NULL AS UNIQUEIDENTIFIER) AS branch_id, CAST(0 AS BIT) AS is_owner FROM dbo.super_admin WHERE super_admin_id = $1',
  Admin:
    'SELECT full_name, cabang_id AS branch_id, COALESCE(is_owner, CAST(0 AS BIT)) AS is_owner FROM dbo.admin WHERE admin_id = $1',
  User:
    'SELECT full_name, CAST(NULL AS UNIQUEIDENTIFIER) AS branch_id, CAST(0 AS BIT) AS is_owner FROM dbo.users WHERE user_id = $1',
};

export const me = async (req: Request, res: Response): Promise<void> => {
  const u = req.user!;
  try {
    const r = await pool.query(NAME_SQL[u.role], [u.id]);
    res.json({
      user: {
        id: u.id,
        full_name: r.rows[0]?.full_name ?? null,
        email: u.email,
        role: u.role,
        is_owner: Boolean(r.rows[0]?.is_owner),
        branch_id: r.rows[0]?.branch_id ?? null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const RESET_INVALID_MSG = 'Tautan reset tidak valid atau sudah kedaluwarsa';
const RESET_MENIT = 30;

const FIND_RESET_ACCOUNT_SQL = `
  SELECT TOP 1 id, role, is_active FROM (
    SELECT admin_id AS id, 'Admin' AS role, is_active, 1 AS prio FROM dbo.admin WHERE email = $1
    UNION ALL
    SELECT user_id, 'User', is_active, 2 FROM dbo.users WHERE email = $1
  ) a
  ORDER BY prio`;

const ACCOUNT_TABLE: Record<ResetOwner, { tabel: string; pk: string }> = {
  User: { tabel: 'dbo.users', pk: 'user_id' },
  Admin: { tabel: 'dbo.admin', pk: 'admin_id' },
};

const FIND_RESET_SQL = `
  SELECT pr.reset_id,
         CASE WHEN pr.admin_id IS NOT NULL THEN 'Admin' ELSE 'User' END AS role,
         COALESCE(pr.admin_id, pr.user_id) AS id,
         COALESCE(a.email, u.email) AS email
  FROM dbo.password_reset pr
  LEFT JOIN dbo.admin a ON a.admin_id = pr.admin_id AND a.is_active = 1
  LEFT JOIN dbo.users u ON u.user_id = pr.user_id AND u.is_active = 1
  WHERE pr.token_hash = $1 AND pr.used_at IS NULL AND pr.expires_at > dbo.now_wib()
    AND (a.admin_id IS NOT NULL OR u.user_id IS NOT NULL)`;

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0].message });
    return;
  }
  const { email, turnstileToken } = parsed.data;
  const ip = req.ip ?? '0.0.0.0';

  try {
    if (!(await verifyTurnstile(turnstileToken, ip))) {
      res.status(400).json({ message: 'Verifikasi captcha gagal, silakan coba lagi' });
      return;
    }

    const acc = (
      await pool.query<{ id: string; role: ResetOwner; is_active: boolean }>(FIND_RESET_ACCOUNT_SQL, [email])
    ).rows[0];

    if (!acc) {
      res.status(404).json({ message: 'Email tidak valid' });
      return;
    }
    if (!acc.is_active) {
      res.status(403).json({ message: 'Akun tidak aktif' });
      return;
    }

    const baruSaja = await pool.query(
      `SELECT TOP 1 1 AS ada FROM dbo.password_reset
       WHERE ${OWNER_COLUMN[acc.role]} = $1 AND created_at > DATEADD(MINUTE, -2, dbo.now_wib())`,
      [acc.id]
    );

    if (baruSaja.rows.length === 0) {
      const token = await withTx({ id: acc.id, role: acc.role, email, ip }, (c) =>
        buatTokenReset(c, acc.role, acc.id, RESET_MENIT)
      );

      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      sendResetEmail(email, `${frontendUrl}/reset-password?token=${token}`).catch((err) =>
        console.error('Gagal mengirim email reset:', err)
      );
    }

    res.json({ message: 'Tautan reset password telah dikirim ke email Anda' });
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
      const claim = await c.query(
        `UPDATE dbo.password_reset SET used_at = dbo.now_wib()
         WHERE reset_id = $1 AND used_at IS NULL AND expires_at > dbo.now_wib()`,
        [reset_id]
      );
      if (claim.rowCount === 0) return false;

      await c.query(
        `UPDATE ${tabel} SET password_hash = $2, password_changed_at = dbo.now_wib() WHERE ${pk} = $1`,
        [id, password_hash]
      );
      await c.query(
        `UPDATE dbo.password_reset SET used_at = dbo.now_wib() WHERE ${kolom} = $1 AND used_at IS NULL`,
        [id]
      );
      await c.query(
        'UPDATE dbo.login_attempt SET jumlah_gagal = 0, rentang_terkunci = NULL WHERE email = $1',
        [email]
      );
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

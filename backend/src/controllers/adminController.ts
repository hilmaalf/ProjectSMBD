import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool, { withTx, isUniqueError, errorText } from '../config/db';
import {
  createAdminSchema,
  idParamSchema,
  listAdminsQuerySchema,
  updateAdminProfileSchema,
  setStatusSchema,
} from '../validators/adminSchema';
import { emailDomainExists } from '../services/emailDomain';
import { buatTokenReset } from '../services/resetToken';
import { sendInviteEmail, sendAdminResetEmail } from '../services/mailer';

const BCRYPT_ROUNDS = 12;
const UNDANGAN_MENIT = 24 * 60;

const ADMIN_SELECT = `
  SELECT a.admin_id AS id,
         a.username,
         a.full_name,
         a.email,
         a.no_whatsapp,
         a.cabang_id AS branch_id,
         c.nama_cabang,
         COALESCE(a.is_owner, CAST(0 AS BIT)) AS is_owner,
         a.is_active,
         a.last_login,
         a.created_at
  FROM dbo.admin a
  LEFT JOIN dbo.cabang c ON c.cabang_id = a.cabang_id`;

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const serverError = (res: Response, err: unknown): void => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server' });
};

// POST /admins
export const createAdmin = async (req: Request, res: Response): Promise<void> => {
  const body = createAdminSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({
      message: body.error.issues[0].message,
      errors: body.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }
  const { username, full_name, email, no_whatsapp, branch_id } = body.data;

  try {
    if (!(await emailDomainExists(email))) {
      res.status(400).json({ message: 'Domain email tidak ditemukan, gunakan email yang aktif' });
      return;
    }

    const ada = await pool.query(
      `SELECT TOP 1 1 AS ada FROM (
         SELECT 1 AS x FROM dbo.super_admin WHERE email = $1
         UNION ALL SELECT 1 FROM dbo.admin WHERE email = $1
         UNION ALL SELECT 1 FROM dbo.users WHERE email = $1
       ) u`,
      [email]
    );
    if (ada.rows.length > 0) {
      res.status(409).json({ message: 'Email sudah terdaftar' });
      return;
    }

    const hashAcak = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), BCRYPT_ROUNDS);
    const newId = crypto.randomUUID();
    const superAdminId = req.user?.role === 'SuperAdmin' ? req.user.id : null;

    const actor = actorOf(req);
    const { admin, token } = await withTx(actor, async (c) => {
      const targetCabangId =
        branch_id ??
        (await c.query(`SELECT dbo.fn_default_cabang_id() AS id`)).rows[0]?.id ??
        null;

      await c.query(
        `INSERT INTO dbo.admin (admin_id, super_admin_id, cabang_id, username, full_name, email, no_whatsapp, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [newId, superAdminId, targetCabangId, username, full_name, email, no_whatsapp, hashAcak]
      );
      const baru = (await c.query(`${ADMIN_SELECT} WHERE a.admin_id = $1`, [newId])).rows[0];
      const t = await buatTokenReset(c, 'Admin', newId, UNDANGAN_MENIT);
      return { admin: baru, token: t };
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    let emailTerkirim = true;
    try {
      await sendInviteEmail(email, full_name, `${frontendUrl}/reset-password?token=${token}&tipe=undangan`);
    } catch (err) {
      emailTerkirim = false;
      console.error('Gagal mengirim email undangan admin:', err);
    }

    res.status(201).json({
      message: emailTerkirim
        ? 'Admin berhasil dibuat, undangan atur password sudah dikirim ke emailnya'
        : 'Admin berhasil dibuat, tetapi email undangan gagal terkirim. Minta admin memakai "lupa password" dengan emailnya',
      email_terkirim: emailTerkirim,
      data: admin,
    });
  } catch (err: any) {
    if (isUniqueError(err)) {
      const msg = errorText(err).toLowerCase().includes('username')
        ? 'Username sudah dipakai'
        : 'Email sudah terdaftar';
      res.status(409).json({ message: msg });
      return;
    }
    serverError(res, err);
  }
};

// GET /admins
export const listAdmins = async (req: Request, res: Response): Promise<void> => {
  const q = listAdminsQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const { page, limit, search, is_active } = q.data;

  const where: string[] = [];
  const params: unknown[] = [];
  if (search) {
    params.push(`%${search}%`);
    where.push(`(a.full_name LIKE $${params.length} OR a.email LIKE $${params.length} OR a.username LIKE $${params.length})`);
  }
  if (is_active !== undefined) {
    params.push(is_active === 'true');
    where.push(`a.is_active = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    const total = Number(
      (await pool.query(`SELECT COUNT(*) AS total FROM dbo.admin a ${whereSql}`, params)).rows[0]?.total ?? 0
    );
    const rows = (
      await pool.query(
        `${ADMIN_SELECT}
         ${whereSql}
         ORDER BY a.created_at DESC, a.admin_id
         OFFSET $${params.length + 1} ROWS FETCH NEXT $${params.length + 2} ROWS ONLY`,
        [...params, (page - 1) * limit, limit]
      )
    ).rows;
    res.json({ data: rows, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } });
  } catch (err) {
    serverError(res, err);
  }
};

// GET /admins/:id
export const getAdmin = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({
      message: id.error.issues[0].message,
      errors: id.error.issues.map((i) => ({ field: 'id', message: i.message })),
    });
    return;
  }
  try {
    const r = await pool.query(`${ADMIN_SELECT} WHERE a.admin_id = $1`, [id.data.id]);
    if (r.rows.length === 0) {
      res.status(404).json({ message: 'Admin tidak ditemukan' });
      return;
    }
    res.json({ data: r.rows[0] });
  } catch (err) {
    serverError(res, err);
  }
};

// PATCH /admins/:id/profile
export const updateAdminProfile = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({
      message: id.error.issues[0].message,
      errors: id.error.issues.map((i) => ({ field: 'id', message: i.message })),
    });
    return;
  }
  const body = updateAdminProfileSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({
      message: body.error.issues[0].message,
      errors: body.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
    return;
  }

  try {
    if (body.data.email) {
      const ada = await pool.query(
        `SELECT TOP 1 1 AS ada FROM (
           SELECT 1 AS x FROM dbo.super_admin WHERE email = $1
           UNION ALL SELECT 1 FROM dbo.admin WHERE email = $1 AND admin_id <> $2
           UNION ALL SELECT 1 FROM dbo.users WHERE email = $1
         ) u`,
        [body.data.email, id.data.id]
      );
      if (ada.rows.length > 0) {
        res.status(409).json({ message: 'Email sudah terdaftar' });
        return;
      }
    }

    const admin = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.admin
         SET full_name = COALESCE($2, full_name),
             no_whatsapp = COALESCE($3, no_whatsapp),
             email = COALESCE($4, email),
             cabang_id = COALESCE($5, cabang_id)
         WHERE admin_id = $1`,
        [
          id.data.id,
          body.data.full_name ?? null,
          body.data.no_whatsapp ?? null,
          body.data.email ?? null,
          body.data.branch_id ?? null,
        ]
      );
      if (upd.rowCount === 0) return null;
      return (await c.query(`${ADMIN_SELECT} WHERE a.admin_id = $1`, [id.data.id])).rows[0] ?? null;
    });

    if (!admin) {
      res.status(404).json({ message: 'Admin tidak ditemukan' });
      return;
    }
    res.json({ message: 'Profil admin berhasil diperbarui', data: admin });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Email sudah terdaftar' });
      return;
    }
    serverError(res, err);
  }
};

// PATCH /admins/:id/status
export const setAdminStatus = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({
      message: id.error.issues[0].message,
      errors: id.error.issues.map((i) => ({ field: 'id', message: i.message })),
    });
    return;
  }
  const body = setStatusSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({
      message: 'is_active harus true atau false',
      errors: body.error.issues.map((i) => ({ field: 'is_active', message: i.message })),
    });
    return;
  }

  try {
    const check = await pool.query(
      'SELECT COALESCE(is_owner, CAST(0 AS BIT)) AS is_owner FROM dbo.admin WHERE admin_id = $1',
      [id.data.id]
    );
    if (check.rows.length === 0) {
      res.status(404).json({ message: 'Admin tidak ditemukan' });
      return;
    }
    if (check.rows[0].is_owner && !body.data.is_active) {
      res.status(403).json({ message: 'Akun paten Owner tidak dapat dinonaktifkan' });
      return;
    }

    const admin = await withTx(actorOf(req), async (c) => {
      await c.query('UPDATE dbo.admin SET is_active = $2 WHERE admin_id = $1', [
        id.data.id,
        body.data.is_active,
      ]);
      const r = await c.query(
        `SELECT admin_id AS id, username, full_name, COALESCE(is_owner, CAST(0 AS BIT)) AS is_owner, is_active
         FROM dbo.admin WHERE admin_id = $1`,
        [id.data.id]
      );
      return r.rows[0];
    });
    res.json({ message: admin.is_active ? 'Akun admin diaktifkan' : 'Akun admin dinonaktifkan', data: admin });
  } catch (err) {
    serverError(res, err);
  }
};

// POST /admins/:id/reset-password
export const resetAdminPassword = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({
      message: id.error.issues[0].message,
      errors: id.error.issues.map((i) => ({ field: 'id', message: i.message })),
    });
    return;
  }

  try {
    const adminRes = await pool.query<{ admin_id: string; full_name: string; email: string; is_active: boolean }>(
      'SELECT admin_id, full_name, email, is_active FROM dbo.admin WHERE admin_id = $1',
      [id.data.id]
    );

    if (adminRes.rows.length === 0) {
      res.status(404).json({ message: 'Admin tidak ditemukan' });
      return;
    }

    const admin = adminRes.rows[0];
    if (!admin.is_active) {
      res.status(400).json({ message: 'Akun admin sedang dinonaktifkan' });
      return;
    }

    const token = await withTx(actorOf(req), async (c) => {
      const t = await buatTokenReset(c, 'Admin', admin.admin_id, 60);
      await c.query('UPDATE dbo.login_attempt SET jumlah_gagal = 0, rentang_terkunci = NULL WHERE email = $1', [
        admin.email,
      ]);
      await c.query('UPDATE dbo.admin SET failed_login_attempt = 0, lock_until = NULL WHERE admin_id = $1', [
        admin.admin_id,
      ]);
      return t;
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    let emailTerkirim = true;
    try {
      await sendAdminResetEmail(admin.email, admin.full_name, `${frontendUrl}/reset-password?token=${token}`);
    } catch (err) {
      emailTerkirim = false;
      console.error('Gagal mengirim email reset password admin:', err);
    }

    res.json({
      message: emailTerkirim
        ? 'Tautan reset password berhasil dikirim ke email admin'
        : 'Token reset password berhasil dibuat, namun email gagal terkirim. Periksa konfigurasi SMTP.',
      email_terkirim: emailTerkirim,
      data: {
        id: admin.admin_id,
        email: admin.email,
        full_name: admin.full_name,
      },
    });
  } catch (err) {
    serverError(res, err);
  }
};

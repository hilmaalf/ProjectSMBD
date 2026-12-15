import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool, { withTx, isUniqueError } from '../config/db';
import {
  idParamSchema,
  listUsersQuerySchema,
  updateProfileSchema,
  setStatusSchema,
  deleteAccountSchema,
  transactionsQuerySchema,
} from '../validators/userSchema';

const USER_FIELDS = 'user_id AS id, full_name, email, no_whatsapp, is_active, last_login, created_at';

export const listUsers = async (req: Request, res: Response): Promise<void> => {
  const q = listUsersQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const { page, limit, search, is_active } = q.data;

  const where: string[] = [];
  const params: unknown[] = [];
  if (search) {
    params.push(`%${search}%`);
    where.push(`(full_name LIKE $${params.length} OR email LIKE $${params.length})`);
  }
  if (is_active !== undefined) {
    params.push(is_active === 'true');
    where.push(`is_active = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    const total = Number(
      (await pool.query(`SELECT COUNT(*) AS total FROM dbo.users ${whereSql}`, params)).rows[0]?.total ?? 0
    );
    const rows = (
      await pool.query(
        `SELECT ${USER_FIELDS} FROM dbo.users ${whereSql}
         ORDER BY created_at DESC, user_id
         OFFSET $${params.length + 1} ROWS FETCH NEXT $${params.length + 2} ROWS ONLY`,
        [...params, (page - 1) * limit, limit]
      )
    ).rows;

    res.json({
      data: rows,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const getUser = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (req.user!.role === 'User' && req.user!.id !== id.data.id) {
    res.status(403).json({ message: 'Akses ditolak' });
    return;
  }

  try {
    const r = await pool.query(`SELECT ${USER_FIELDS} FROM dbo.users WHERE user_id = $1`, [id.data.id]);
    if (r.rows.length === 0) {
      res.status(404).json({ message: 'User tidak ditemukan' });
      return;
    }
    res.json({ data: r.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (req.user!.role === 'User' && req.user!.id !== id.data.id) {
    res.status(403).json({ message: 'Akses ditolak' });
    return;
  }
  const body = updateProfileSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  try {
    const actor = { id: req.user!.id, role: req.user!.role, email: req.user!.email, ip: req.ip ?? '0.0.0.0' };
    const updated = await withTx(actor, async (c) => {
      const upd = await c.query(
        `UPDATE dbo.users
         SET full_name = COALESCE($2, full_name), no_whatsapp = COALESCE($3, no_whatsapp)
         WHERE user_id = $1`,
        [id.data.id, body.data.full_name ?? null, body.data.no_whatsapp ?? null]
      );
      if (upd.rowCount === 0) return null;
      return (await c.query(`SELECT ${USER_FIELDS} FROM dbo.users WHERE user_id = $1`, [id.data.id])).rows[0];
    });

    if (!updated) {
      res.status(404).json({ message: 'User tidak ditemukan' });
      return;
    }
    res.json({ message: 'Profil berhasil diperbarui', data: updated });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nomor WhatsApp sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const setUserStatus = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  const body = setStatusSchema.safeParse(req.body);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ message: 'is_active harus true atau false' });
    return;
  }
  const { is_active } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const actor = { id: req.user!.id, role: req.user!.role, email: req.user!.email, ip: req.ip ?? '0.0.0.0' };
    const result = await withTx(actor, async (c) => {
      const spRes = await c.query(
        'EXEC dbo.sp_set_user_status @user_id = $1, @is_active = $2, @admin_id = $3',
        [id.data.id, is_active, adminId]
      );
      const row = spRes.rows[0];
      if (row?.result === 'NOT_FOUND') return null;
      const user = (
        await c.query('SELECT user_id AS id, full_name, email, is_active FROM dbo.users WHERE user_id = $1', [id.data.id])
      ).rows[0];
      return { user, cancelled: Number(row?.antrean_dibatalkan ?? 0) };
    });

    if (!result) {
      res.status(404).json({ message: 'User tidak ditemukan' });
      return;
    }
    res.json({
      message: is_active ? 'Akun customer diaktifkan' : 'Akun customer dinonaktifkan',
      data: { ...result.user, antrean_dibatalkan: result.cancelled },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (req.user!.id !== id.data.id) {
    res.status(403).json({ message: 'Akses ditolak' });
    return;
  }
  const body = deleteAccountSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  try {
    const u = await pool.query('SELECT password_hash FROM dbo.users WHERE user_id = $1 AND is_active = 1', [id.data.id]);
    if (u.rows.length === 0) {
      res.status(404).json({ message: 'User tidak ditemukan' });
      return;
    }
    if (!(await bcrypt.compare(body.data.password, u.rows[0].password_hash))) {
      res.status(403).json({ message: 'Password salah' });
      return;
    }

    const actor = { id: req.user!.id, role: req.user!.role, email: req.user!.email, ip: req.ip ?? '0.0.0.0' };
    const result = await withTx(actor, async (c) => {
      const spRes = await c.query('EXEC dbo.sp_delete_user_account @user_id = $1', [id.data.id]);
      const row = spRes.rows[0];
      if (row?.result === 'DILAYANI') return 'DILAYANI' as const;
      return { antrean: Number(row?.antrean_dibatalkan ?? 0) };
    });

    if (result === 'DILAYANI') {
      res.status(409).json({ message: 'Antreanmu sedang dilayani, akun bisa dihapus setelah selesai' });
      return;
    }
    res.json({
      message: 'Akun berhasil dihapus',
      antrean_dibatalkan: result.antrean,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const ALL_TX_CTE = `
  WITH all_tx AS (
    SELECT 'layanan' AS jenis,
           b.booking_id AS id,
           CONVERT(VARCHAR(10), b.tanggal_booking, 23) + ' ' + CONVERT(VARCHAR(5), b.jam_booking, 108) AS waktu,
           DATEADD(SECOND, DATEDIFF(SECOND, CAST('00:00:00' AS TIME), b.jam_booking), CAST(b.tanggal_booking AS DATETIME2(0))) AS sort_ts,
           b.status,
           CAST(b.harga AS INT) AS nominal,
           dbo.fn_format_nomor_antrean(b.queue_number) AS nomor,
           tr.nama_treatment AS treatment,
           CAST(tr.durasi AS INT) AS durasi,
           b.cabang_id AS branch_id,
           c.nama_cabang,
           b.karyawan_id AS barber_id,
           k.nama_karyawan AS nama_kapster,
           rv.review_id AS review_id,
           CAST(rv.rating AS INT) AS review_rating,
           rv.komentar AS review_komentar,
           CONVERT(VARCHAR(5), dbo.fn_block_start(b.blok_waktu), 108) AS jam_mulai,
           CONVERT(VARCHAR(5), dbo.fn_block_end(b.blok_waktu + b.jumlah_blok - 1), 108) AS jam_selesai,
           CAST(NULL AS VARCHAR(100)) AS kategori,
           CAST(NULL AS INT) AS qty,
           CAST(NULL AS INT) AS harga_satuan,
           CAST(NULL AS VARCHAR(30)) AS satuan,
           CAST(NULL AS NVARCHAR(MAX)) AS deskripsi_barang,
           CAST(NULL AS VARCHAR(100)) AS confirmed_by_name,
           CAST(NULL AS VARCHAR(20)) AS confirmed_by_role,
           CAST(NULL AS VARCHAR(20)) AS confirmed_at
    FROM dbo.booking b
    JOIN dbo.treatment tr ON tr.treatment_id = b.treatment_id
    LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
    LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id
    LEFT JOIN dbo.review rv ON rv.booking_id = b.booking_id
    WHERE b.user_id = $1

    UNION ALL

    SELECT 'produk' AS jenis,
           po.order_id AS id,
           CONVERT(VARCHAR(16), po.created_date, 120) AS waktu,
           po.created_date AS sort_ts,
           po.status,
           CAST(po.total_harga AS INT) AS nominal,
           po.order_code AS nomor,
           COALESCE(pr.nama_barang, '-') AS treatment,
           CAST(NULL AS INT) AS durasi,
           CAST(NULL AS UNIQUEIDENTIFIER) AS branch_id,
           CAST(NULL AS VARCHAR(100)) AS nama_cabang,
           CAST(NULL AS UNIQUEIDENTIFIER) AS barber_id,
           CAST(NULL AS VARCHAR(100)) AS nama_kapster,
           rv.review_id AS review_id,
           CAST(rv.rating AS INT) AS review_rating,
           rv.komentar AS review_komentar,
           '' AS jam_mulai,
           '' AS jam_selesai,
           COALESCE(pr.kategori, 'Umum') AS kategori,
           CAST(COALESCE(poi.qty, 1) AS INT) AS qty,
           CAST(COALESCE(poi.harga_satuan, po.total_harga) AS INT) AS harga_satuan,
           COALESCE(pr.satuan, 'Pcs') AS satuan,
           COALESCE(pr.deskripsi_barang, '') AS deskripsi_barang,
           COALESCE(a.full_name, '') AS confirmed_by_name,
           CASE WHEN a.admin_id IS NULL THEN '' WHEN a.is_owner = 1 THEN 'Owner' ELSE 'Staff' END AS confirmed_by_role,
           CASE WHEN po.confirmed_by IS NOT NULL THEN CONVERT(VARCHAR(16), po.updated_at, 120) ELSE NULL END AS confirmed_at
    FROM dbo.pesanan_order po
    LEFT JOIN dbo.pesanan_order_item poi ON poi.order_id = po.order_id
    LEFT JOIN dbo.produk pr ON pr.produk_id = poi.product_id
    LEFT JOIN dbo.admin a ON a.admin_id = po.confirmed_by
    LEFT JOIN dbo.review rv ON rv.order_id = po.order_id
    WHERE po.customer_id = $1
  )`;

const TRANSACTIONS_SQL = `
  ${ALL_TX_CTE}
  SELECT jenis, id, waktu, status, nominal, nomor, treatment, durasi,
         branch_id, nama_cabang, barber_id, nama_kapster,
         review_id, review_rating, review_komentar,
         jam_mulai, jam_selesai, kategori, qty, harga_satuan,
         satuan, deskripsi_barang, confirmed_by_name, confirmed_by_role, confirmed_at
  FROM all_tx
  WHERE ($2 = 'semua' OR jenis = $2)
    AND ($3 IS NULL OR LOWER(status) = LOWER($3))
  ORDER BY sort_ts DESC, id
  OFFSET $4 ROWS FETCH NEXT $5 ROWS ONLY`;

const TRANSACTIONS_COUNT_SQL = `
  ${ALL_TX_CTE}
  SELECT COUNT(*) AS total FROM all_tx
  WHERE ($2 = 'semua' OR jenis = $2)
    AND ($3 IS NULL OR LOWER(status) = LOWER($3))`;

const TRANSACTIONS_SUMMARY_SQL = `
  ${ALL_TX_CTE}
  SELECT SUM(CASE WHEN LOWER(status) = 'selesai' THEN 1 ELSE 0 END) AS total_kunjungan,
         SUM(CASE WHEN jenis = 'layanan' AND LOWER(status) = 'selesai' THEN 1 ELSE 0 END) AS total_layanan,
         SUM(CASE WHEN jenis = 'produk' AND LOWER(status) <> 'dibatalkan' THEN 1 ELSE 0 END) AS total_produk,
         COALESCE(SUM(CASE WHEN LOWER(status) = 'selesai' THEN nominal ELSE 0 END), 0) AS total_pembayaran,
         MAX(CASE WHEN LOWER(status) = 'selesai' THEN LEFT(waktu, 10) END) AS kunjungan_terakhir
  FROM all_tx
  WHERE ($2 = 'semua' OR jenis = $2)`;

export const getTransactions = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (req.user!.role === 'User' && req.user!.id !== id.data.id) {
    res.status(403).json({ message: 'Akses ditolak' });
    return;
  }
  const q = transactionsQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const { page, limit, jenis, status } = q.data;

  try {
    const filter = [id.data.id, jenis, status ?? null];
    const [countRes, listRes, summaryRes] = await Promise.all([
      pool.query(TRANSACTIONS_COUNT_SQL, filter),
      pool.query(TRANSACTIONS_SQL, [...filter, (page - 1) * limit, limit]),
      pool.query(TRANSACTIONS_SUMMARY_SQL, [id.data.id, jenis]),
    ]);

    const total = Number(countRes.rows[0]?.total ?? 0);
    const summaryRow = summaryRes.rows[0];

    res.json({
      data: listRes.rows,
      summary: {
        total_kunjungan: Number(summaryRow?.total_kunjungan || 0),
        total_layanan: Number(summaryRow?.total_layanan || 0),
        total_produk: Number(summaryRow?.total_produk || 0),
        total_pembayaran: Number(summaryRow?.total_pembayaran || 0),
        kunjungan_terakhir: summaryRow?.kunjungan_terakhir || null,
      },
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
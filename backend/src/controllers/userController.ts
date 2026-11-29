import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool, { withTx } from '../config/db';
import {idParamSchema,listUsersQuerySchema,updateProfileSchema,setStatusSchema,deleteAccountSchema,transactionsQuerySchema} from '../validators/userSchema';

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
    params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    where.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  if (is_active !== undefined) {
    params.push(is_active === 'true');
    where.push(`is_active = $${params.length}`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  try {
    const total = Number((await pool.query(`SELECT COUNT(*) FROM users ${whereSql}`, params)).rows[0].count);
    const rows = (
      await pool.query(
        `SELECT ${USER_FIELDS} FROM users ${whereSql}
         ORDER BY created_at DESC, user_id
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, (page - 1) * limit]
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

// GET /users/:id  (Customer hanya dirinya sendiri, Admin dan SuperAdmin semua)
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
    const r = await pool.query(`SELECT ${USER_FIELDS} FROM users WHERE user_id = $1`, [id.data.id]);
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

// PATCH /users/:id/profile  (Customer hanya dirinya sendiri, SuperAdmin semua)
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
      const r = await c.query(
        `UPDATE users
         SET full_name = COALESCE($2, full_name), no_whatsapp = COALESCE($3, no_whatsapp)
         WHERE user_id = $1
         RETURNING ${USER_FIELDS}`,
        [id.data.id, body.data.full_name ?? null, body.data.no_whatsapp ?? null]
      );
      return r.rows[0];
    });

    if (!updated) {
      res.status(404).json({ message: 'User tidak ditemukan' });
      return;
    }
    res.json({ message: 'Profil berhasil diperbarui', data: updated });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ message: 'Nomor WhatsApp sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /users/:id/status  (SuperAdmin) - aktifkan atau nonaktifkan akun customer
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

  try {
    const actor = { id: req.user!.id, role: req.user!.role, email: req.user!.email, ip: req.ip ?? '0.0.0.0' };
    const result = await withTx(actor, async (c) => {
      const r = await c.query(
        'UPDATE users SET is_active = $2 WHERE user_id = $1 RETURNING user_id AS id, full_name, email, is_active',
        [id.data.id, is_active]
      );
      if (r.rows.length === 0) return null;

      // Saat dinonaktifkan, antrean yang belum dilayani ikut dibatalkan
      let cancelled = 0;
      if (!is_active) {
        const q = await c.query(
          `UPDATE bookings SET status = 'Batal', finished_at = now_wib()
           WHERE customer_id = $1 AND status IN ('Menunggu', 'Dipanggil')`,
          [id.data.id]
        );
        cancelled = q.rowCount ?? 0;
      }
      return { user: r.rows[0], cancelled };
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

// DELETE /users/:id  (Customer, hanya akunnya sendiri)
// Akun tidak dihapus dari tabel: riwayat antrean dan transaksi harus tetap utuh. Datanya dianonimkan.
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
    // Konfirmasi password dulu
    const u = await pool.query('SELECT password_hash FROM users WHERE user_id = $1 AND is_active', [id.data.id]);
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
      // Antrean yang sedang dilayani tidak bisa diputus di tengah jalan
      const sedang = await c.query(
        `SELECT 1 FROM bookings WHERE customer_id = $1 AND status = 'Dilayani' LIMIT 1`,
        [id.data.id]
      );
      if (sedang.rows.length > 0) return 'DILAYANI' as const;

      // Batalkan yang belum berjalan
      const q = await c.query(
        `UPDATE bookings SET status = 'Batal', finished_at = now_wib()
         WHERE customer_id = $1 AND status IN ('Menunggu', 'Dipanggil')`,
        [id.data.id]
      );
      const o = await c.query(
        `UPDATE product_orders SET status = 'Batal' WHERE user_id = $1 AND status = 'Menunggu'`,
        [id.data.id]
      );

      // Matikan token reset password yang masih berlaku
      await c.query(
        'UPDATE password_resets SET used_at = now_wib() WHERE user_id = $1 AND used_at IS NULL',
        [id.data.id]
      );

      // Anonimkan identitas dan nonaktifkan akun. Email dan WhatsApp diganti nilai unik
      // supaya yang lama bisa dipakai mendaftar lagi (kolomnya UNIQUE).
      await c.query(
        `UPDATE users
         SET full_name = 'Akun Dihapus',
             email = 'hapus-' || user_id::text || '@dihapus.invalid',
             no_whatsapp = 'x' || substr(replace(user_id::text, '-', ''), 1, 14),
             password_hash = '!',
             is_active = FALSE
         WHERE user_id = $1`,
        [id.data.id]
      );
      return { antrean: q.rowCount ?? 0, pesanan: o.rowCount ?? 0 };
    });

    if (result === 'DILAYANI') {
      res.status(409).json({ message: 'Antreanmu sedang dilayani, akun bisa dihapus setelah selesai' });
      return;
    }
    res.json({
      message: 'Akun berhasil dihapus',
      antrean_dibatalkan: result.antrean,
      pesanan_dibatalkan: result.pesanan,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const nomor = (n: number): string => `Q-${String(n).padStart(3, '0')}`;

// Gabungan layanan (bookings) dan pembelian produk (product_orders) milik satu customer.
// Kedua cabang UNION harus punya kolom yang sama, jadi kolom yang tidak relevan diisi NULL.
const TRANSACTIONS_SQL = `
  SELECT t.jenis, t.id,
         to_char(t.waktu, 'YYYY-MM-DD HH24:MI') AS waktu,
         t.status, t.nominal, t.treatment, t.nomor_antrean, t.jam_mulai, t.jam_selesai, t.items
  FROM (
    SELECT 'layanan' AS jenis, b.booking_id AS id, (b.tanggal + b.jam_booking) AS waktu,
           b.status, b.harga AS nominal,
           tr.nama_treatment AS treatment, b.queue_number AS nomor_antrean,
           to_char(fn_block_start(b.blok_awal), 'HH24:MI') AS jam_mulai,
           to_char(fn_block_end(b.blok_awal + b.jumlah_blok - 1), 'HH24:MI') AS jam_selesai,
           NULL::json AS items
    FROM bookings b
    JOIN treatments tr ON tr.treatment_id = b.treatment_id
    WHERE b.customer_id = $1
    UNION ALL
    SELECT 'produk', o.order_id, o.created_at, o.status, o.total_harga,
           NULL::varchar, NULL::int, NULL::text, NULL::text,
           (SELECT json_agg(json_build_object('nama_barang', p.nama_barang, 'qty', i.qty,
                                              'harga_satuan', i.harga_satuan, 'subtotal', i.subtotal)
                            ORDER BY p.nama_barang)
            FROM product_order_items i
            JOIN products p ON p.product_id = i.product_id
            WHERE i.order_id = o.order_id)
    FROM product_orders o
    WHERE o.user_id = $1
  ) t
  WHERE ($2::text = 'semua' OR t.jenis = $2::text) AND ($3::text IS NULL OR t.status = $3::text)
  ORDER BY t.waktu DESC, t.id
  LIMIT $4 OFFSET $5`;

// Versi ringan untuk menghitung total (tanpa mengambil rincian barang)
const TRANSACTIONS_COUNT_SQL = `
  SELECT COUNT(*) FROM (
    SELECT 'layanan' AS jenis, b.status FROM bookings b WHERE b.customer_id = $1
    UNION ALL
    SELECT 'produk', o.status FROM product_orders o WHERE o.user_id = $1
  ) t
  WHERE ($2::text = 'semua' OR t.jenis = $2::text) AND ($3::text IS NULL OR t.status = $3::text)`;

// GET /users/:id/transactions  (Customer, hanya dirinya sendiri) - riwayat layanan dan pembelian produk
export const getTransactions = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (req.user!.id !== id.data.id) {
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
    const total = Number((await pool.query(TRANSACTIONS_COUNT_SQL, filter)).rows[0].count);
    const rows = (await pool.query(TRANSACTIONS_SQL, [...filter, limit, (page - 1) * limit])).rows;

    const data = rows.map((r) =>
      r.jenis === 'layanan'
        ? {
            jenis: r.jenis,
            id: r.id,
            waktu: r.waktu,
            status: r.status,
            nominal: r.nominal,
            nomor: nomor(r.nomor_antrean),
            treatment: r.treatment,
            jam_mulai: r.jam_mulai,
            jam_selesai: r.jam_selesai,
          }
        : {
            jenis: r.jenis,
            id: r.id,
            waktu: r.waktu,
            status: r.status,
            nominal: r.nominal,
            items: r.items ?? [],
          }
    );

    res.json({
      data,
      pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isUniqueError, isFkError } from '../config/db';
import { createBranchSchema, idParamSchema, updateBranchSchema } from '../validators/branchSchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

// Mapping tabel ERD dbo.cabang (+ setting_operasional) ke format DTO frontend /api/v1/branches
const BRANCH_SELECT = `
  SELECT c.cabang_id AS id,
         UPPER(LEFT(REPLACE(c.nama_cabang, ' ', ''), 8)) AS kode_cabang,
         c.nama_cabang,
         CASE WHEN c.nama_cabang LIKE '%Pusat%' THEN 'Pusat' ELSE 'Cabang' END AS tipe,
         c.alamat,
         '' AS kota,
         c.no_whatsapp,
         '' AS foto_url,
         '' AS maps_url,
         CONVERT(VARCHAR(5), COALESCE(s.jam_buka, CAST('08:00:00' AS TIME)), 108) AS jam_buka,
         CONVERT(VARCHAR(5), COALESCE(s.jam_tutup, CAST('12:30:00' AS TIME)), 108) AS jam_tutup,
         COALESCE(s.jumlah_blok_waktu, 6) AS jumlah_blok_waktu,
         COALESCE(c.hari_operasional, '3,4,5,6') AS hari_operasional,
         c.tanggal_buka,
         c.is_active,
         c.created_at,
         (SELECT COUNT(*) FROM dbo.karyawan k WHERE k.cabang_id = c.cabang_id AND k.is_active = 1) AS jumlah_kapster,
         CAST(0 AS FLOAT) AS avg_rating,
         0 AS review_count
  FROM dbo.cabang c
  LEFT JOIN dbo.setting_operasional s ON s.setting_id = 1`;

// GET /branches
export const listBranches = async (req: Request, res: Response): Promise<void> => {
  const isStaff = req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
  const showAll = isStaff && req.query.all === 'true';

  try {
    const where = showAll ? '' : 'WHERE c.is_active = 1';
    const r = await pool.query(
      `${BRANCH_SELECT}
       ${where}
       ORDER BY CASE WHEN c.nama_cabang LIKE '%Pusat%' THEN 0 ELSE 1 END, c.tanggal_buka ASC, c.created_at ASC`
    );
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// POST /branches
export const createBranch = async (req: Request, res: Response): Promise<void> => {
  const body = createBranchSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const newId = crypto.randomUUID();
  const alamatFull = d.kota ? `${d.alamat}${d.alamat ? ', ' : ''}${d.kota}` : d.alamat;

  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.cabang (cabang_id, nama_cabang, alamat, no_whatsapp, hari_operasional)
         VALUES ($1, $2, $3, $4, $5)`,
        [newId, d.nama_cabang, alamatFull, d.no_whatsapp ?? '', d.hari_operasional]
      );
      return (await c.query(`${BRANCH_SELECT} WHERE c.cabang_id = $1`, [newId])).rows[0];
    });
    res.status(201).json({ message: 'Cabang berhasil ditambahkan', data: created });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama cabang sudah digunakan' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /branches/:id
export const updateBranch = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateBranchSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const existing = (await c.query('SELECT cabang_id FROM dbo.cabang WHERE cabang_id = $1', [id.data.id])).rows[0];
      if (!existing) return { notFound: true as const };

      if (d.jam_buka && d.jam_tutup && d.jam_tutup <= d.jam_buka) {
        return { badHours: true as const };
      }

      await c.query(
        `UPDATE dbo.cabang
         SET nama_cabang = COALESCE($2, nama_cabang),
             alamat      = COALESCE($3, alamat),
             no_whatsapp = COALESCE($4, no_whatsapp),
         is_active   = COALESCE($5, is_active),
         hari_operasional = COALESCE($6, hari_operasional)
         WHERE cabang_id = $1`,
        [
          id.data.id,
          d.nama_cabang ?? null,
          d.alamat ?? null,
          d.no_whatsapp ?? null,
          d.is_active ?? null,
          d.hari_operasional ?? null,
        ]
      );

      if (d.jam_buka || d.jam_tutup || d.jumlah_blok_waktu) {
        await c.query(
          `UPDATE dbo.setting_operasional
           SET jam_buka          = COALESCE(TRY_CAST($1 AS TIME(0)), jam_buka),
               jam_tutup         = COALESCE(TRY_CAST($2 AS TIME(0)), jam_tutup),
               jumlah_blok_waktu = COALESCE($3, jumlah_blok_waktu),
               terakhir_diperbarui = dbo.now_wib()
           WHERE setting_id = 1`,
          [d.jam_buka ?? null, d.jam_tutup ?? null, d.jumlah_blok_waktu ?? null]
        );
      }

      const row = (await c.query(`${BRANCH_SELECT} WHERE c.cabang_id = $1`, [id.data.id])).rows[0];
      return { row };
    });

    if ('notFound' in out) {
      res.status(404).json({ message: 'Cabang tidak ditemukan' });
      return;
    }
    if ('badHours' in out) {
      res.status(400).json({ message: 'Jam tutup harus lebih besar dari jam buka' });
      return;
    }
    res.json({ message: 'Data cabang berhasil diperbarui', data: out.row });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama cabang sudah digunakan' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// DELETE /branches/:id
export const deleteBranch = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const cur = (
        await c.query('SELECT cabang_id AS id, nama_cabang FROM dbo.cabang WHERE cabang_id = $1', [id.data.id])
      ).rows[0];
      if (!cur) return { error: [404, 'Cabang tidak ditemukan'] as const };
      if (String(cur.nama_cabang).toLowerCase().includes('pusat')) {
        return { error: [409, 'Cabang Pusat tidak dapat dihapus'] as const };
      }

      await c.query('DELETE FROM dbo.cabang WHERE cabang_id = $1', [id.data.id]);
      return { data: cur };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }
    res.json({ message: 'Cabang berhasil dihapus', data: out.data });
  } catch (err: any) {
    if (isFkError(err)) {
      res.status(409).json({ message: 'Cabang masih memiliki data antrean/staff/kapster, nonaktifkan saja jika tidak dipakai' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isFkError } from '../config/db';
import { createBarberSchema, idParamSchema, updateBarberSchema } from '../validators/barberSchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

// Mapping tabel ERD dbo.karyawan ke format DTO frontend /api/v1/barbers
const BARBER_SELECT = `
  SELECT k.karyawan_id AS id,
         k.cabang_id AS branch_id,
         c.nama_cabang,
         '' AS kota,
         k.nama_karyawan AS nama_kapster,
         k.jabatan AS spesialisasi,
         k.no_whatsapp,
         DATEDIFF(YEAR, k.tanggal_masuk, CAST(dbo.now_wib() AS DATE)) AS pengalaman_tahun,
         '' AS bio,
         k.is_active,
         k.created_at,
         CAST(0 AS FLOAT) AS avg_rating,
         0 AS review_count,
         (SELECT COUNT(*) FROM dbo.booking bk WHERE bk.karyawan_id = k.karyawan_id AND bk.status = 'Selesai') AS total_layanan
  FROM dbo.karyawan k
  JOIN dbo.cabang c ON c.cabang_id = k.cabang_id`;

// GET /barbers
export const listBarbers = async (req: Request, res: Response): Promise<void> => {
  const isStaff = req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
  const showAll = isStaff && req.query.all === 'true';
  const branchId =
    typeof req.query.branch_id === 'string' && req.query.branch_id.trim() ? req.query.branch_id.trim() : null;

  if (branchId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(branchId)) {
    res.status(400).json({ message: 'branch_id tidak valid' });
    return;
  }

  const conds: string[] = [];
  const params: unknown[] = [];
  if (!showAll) conds.push('k.is_active = 1');
  if (branchId) {
    params.push(branchId);
    conds.push(`k.cabang_id = $${params.length}`);
  }
  const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';

  try {
    const r = await pool.query(
      `${BARBER_SELECT}
       ${where}
       ORDER BY k.is_active DESC, k.tanggal_masuk ASC, k.nama_karyawan ASC`,
      params
    );
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// POST /barbers
export const createBarber = async (req: Request, res: Response): Promise<void> => {
  const body = createBarberSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const newId = crypto.randomUUID();

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const br = await c.query('SELECT cabang_id FROM dbo.cabang WHERE cabang_id = $1', [d.branch_id]);
      if (br.rows.length === 0) return { notFoundBranch: true as const };

      await c.query(
        `INSERT INTO dbo.karyawan (karyawan_id, cabang_id, nama_karyawan, jabatan, no_whatsapp)
         VALUES ($1, $2, $3, $4, $5)`,
        [newId, d.branch_id, d.nama_kapster, d.spesialisasi || 'Kapster', d.no_whatsapp ?? '']
      );
      const row = (await c.query(`${BARBER_SELECT} WHERE k.karyawan_id = $1`, [newId])).rows[0];
      return { row };
    });

    if ('notFoundBranch' in out) {
      res.status(404).json({ message: 'Cabang tidak ditemukan' });
      return;
    }
    res.status(201).json({ message: 'Kapster berhasil ditambahkan', data: out.row });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /barbers/:id
export const updateBarber = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateBarberSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      if (d.branch_id) {
        const br = await c.query('SELECT 1 AS ada FROM dbo.cabang WHERE cabang_id = $1', [d.branch_id]);
        if (br.rows.length === 0) return { notFoundBranch: true as const };
      }

      const upd = await c.query(
        `UPDATE dbo.karyawan
         SET cabang_id     = COALESCE($2, cabang_id),
             nama_karyawan = COALESCE($3, nama_karyawan),
             jabatan       = COALESCE($4, jabatan),
             no_whatsapp   = COALESCE($5, no_whatsapp),
             is_active     = COALESCE($6, is_active)
         WHERE karyawan_id = $1`,
        [
          id.data.id,
          d.branch_id ?? null,
          d.nama_kapster ?? null,
          d.spesialisasi ?? null,
          d.no_whatsapp ?? null,
          d.is_active ?? null,
        ]
      );
      if (upd.rowCount === 0) return { notFound: true as const };
      const row = (await c.query(`${BARBER_SELECT} WHERE k.karyawan_id = $1`, [id.data.id])).rows[0];
      return { row };
    });

    if ('notFoundBranch' in out) {
      res.status(404).json({ message: 'Cabang tidak ditemukan' });
      return;
    }
    if ('notFound' in out) {
      res.status(404).json({ message: 'Kapster tidak ditemukan' });
      return;
    }
    res.json({ message: 'Data kapster berhasil diperbarui', data: out.row });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// DELETE /barbers/:id
export const deleteBarber = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  try {
    const del = await withTx(actorOf(req), async (c) => {
      const existing = (
        await c.query('SELECT karyawan_id AS id, nama_karyawan AS nama_kapster FROM dbo.karyawan WHERE karyawan_id = $1', [
          id.data.id,
        ])
      ).rows[0];
      if (!existing) return null;
      await c.query('DELETE FROM dbo.karyawan WHERE karyawan_id = $1', [id.data.id]);
      return existing;
    });
    if (!del) {
      res.status(404).json({ message: 'Kapster tidak ditemukan' });
      return;
    }
    res.json({ message: 'Kapster berhasil dihapus', data: del });
  } catch (err: any) {
    if (isFkError(err)) {
      res.status(409).json({
        message: 'Kapster sudah memiliki riwayat antrean, nonaktifkan saja jika tidak bertugas',
      });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

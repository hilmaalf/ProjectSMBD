import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isUniqueError } from '../config/db';
import {
  idParamSchema,
  listTreatmentsQuerySchema,
  createTreatmentSchema,
  updateTreatmentSchema,
} from '../validators/treatmentSchema';

const isStaff = (req: Request): boolean => req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const TREATMENT_SQL = `
  SELECT t.treatment_id AS id,
         t.nama_treatment,
         t.deskripsi,
         CAST(t.harga AS INT) AS harga,
         CAST(t.durasi AS INT) AS durasi,
         t.is_active,
         CAST(CEILING(CAST(t.durasi AS FLOAT) / NULLIF(dbo.fn_block_minutes(), 0)) AS INT) AS jumlah_blok
  FROM dbo.treatment t`;

interface TreatmentRow {
  id: string;
  nama_treatment: string;
  deskripsi: string;
  harga: number;
  durasi: number;
  is_active: boolean;
  jumlah_blok: number | null;
}

const toDto = ({ is_active, jumlah_blok, ...rest }: TreatmentRow, staff: boolean) => ({
  ...rest,
  jumlah_blok,
  perlu_konsultasi: false,
  ...(staff ? { is_active: Boolean(is_active) } : {}),
});

export const listTreatments = async (req: Request, res: Response): Promise<void> => {
  const q = listTreatmentsQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const staff = isStaff(req);
  const filter = staff ? q.data.is_active ?? 'true' : 'true';

  try {
    const where = filter === 'all' ? '' : `WHERE t.is_active = ${filter === 'true' ? '1' : '0'}`;
    const r = await pool.query<TreatmentRow>(`${TREATMENT_SQL} ${where} ORDER BY t.harga, t.nama_treatment`);
    res.json({ data: r.rows.map((row) => toDto(row, staff)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createTreatment = async (req: Request, res: Response): Promise<void> => {
  const body = createTreatmentSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { nama_treatment, deskripsi, harga, durasi } = body.data;
  const newId = crypto.randomUUID();

  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.treatment (treatment_id, nama_treatment, deskripsi, harga, durasi)
         VALUES ($1, $2, $3, $4, $5)`,
        [newId, nama_treatment, deskripsi, harga, durasi]
      );
      const d = await c.query<TreatmentRow>(`${TREATMENT_SQL} WHERE t.treatment_id = $1`, [newId]);
      return d.rows[0];
    });

    res.status(201).json({ message: 'Treatment berhasil ditambahkan', data: toDto(created, true) });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama treatment sudah dipakai' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateTreatment = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateTreatmentSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { nama_treatment, deskripsi, harga, durasi, is_active } = body.data;

  try {
    const updated = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.treatment
         SET nama_treatment = COALESCE($2, nama_treatment),
             deskripsi      = COALESCE($3, deskripsi),
             harga          = COALESCE($4, harga),
             durasi         = COALESCE($5, durasi),
             is_active      = COALESCE($6, is_active)
         WHERE treatment_id = $1`,
        [id.data.id, nama_treatment ?? null, deskripsi ?? null, harga ?? null, durasi ?? null, is_active ?? null]
      );
      if (upd.rowCount === 0) return null;
      const d = await c.query<TreatmentRow>(`${TREATMENT_SQL} WHERE t.treatment_id = $1`, [id.data.id]);
      return d.rows[0];
    });

    if (!updated) {
      res.status(404).json({ message: 'Treatment tidak ditemukan' });
      return;
    }
    res.json({ message: 'Treatment berhasil diperbarui', data: toDto(updated, true) });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama treatment sudah dipakai' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isUniqueError } from '../config/db';
import {
  idParamSchema,
  listInventoryQuerySchema,
  createInventorySchema,
  updateInventorySchema,
} from '../validators/inventorySchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const INVENTORY_SELECT = `
  SELECT inventaris_id AS id, nama_barang, kategori, kondisi, satuan, CAST(jumlah AS INT) AS jumlah
  FROM dbo.inventaris`;

export const listInventory = async (req: Request, res: Response): Promise<void> => {
  const q = listInventoryQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }

  const { kategori, kondisi, search } = q.data;
  const conditions: string[] = [];
  const params: any[] = [];

  if (kategori && kategori.toLowerCase() !== 'all') {
    params.push(kategori);
    conditions.push(`LOWER(kategori) = LOWER($${params.length})`);
  }
  if (kondisi && kondisi !== 'all') {
    params.push(kondisi);
    conditions.push(`kondisi = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(nama_barang LIKE $${params.length} OR kategori LIKE $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const r = await pool.query(`${INVENTORY_SELECT} ${where} ORDER BY kategori, nama_barang`, params);
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createInventory = async (req: Request, res: Response): Promise<void> => {
  const body = createInventorySchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  const { nama_barang, kategori, kondisi, satuan, jumlah } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;
  const newId = crypto.randomUUID();

  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.inventaris (inventaris_id, admin_id, nama_barang, kategori, kondisi, satuan, jumlah)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [newId, adminId, nama_barang, kategori, kondisi, satuan, jumlah]
      );
      const ins = await c.query(`${INVENTORY_SELECT} WHERE inventaris_id = $1`, [newId]);
      return ins.rows[0];
    });

    res.status(201).json({ message: 'Barang inventaris berhasil ditambahkan', data: created });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama barang sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateInventory = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }

  const body = updateInventorySchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  const fields = body.data;
  const sets: string[] = [];
  const params: any[] = [];

  (Object.keys(fields) as (keyof typeof fields)[]).forEach((key) => {
    if (fields[key] !== undefined) {
      params.push(fields[key]);
      sets.push(`${key} = $${params.length}`);
    }
  });

  if (sets.length === 0) {
    res.status(400).json({ message: 'Tidak ada data yang diubah' });
    return;
  }

  params.push(id.data.id);

  try {
    const updated = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.inventaris
         SET ${sets.join(', ')}
         WHERE inventaris_id = $${params.length}`,
        params
      );
      if (upd.rowCount === 0) return null;
      const r = await c.query(`${INVENTORY_SELECT} WHERE inventaris_id = $1`, [id.data.id]);
      return r.rows[0] ?? null;
    });

    if (!updated) {
      res.status(404).json({ message: 'Barang inventaris tidak ditemukan' });
      return;
    }

    res.json({ message: 'Data inventaris diperbarui', data: updated });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama barang sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const deleteInventory = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }

  try {
    const deleted = await withTx(actorOf(req), async (c) => {
      const existing = (
        await c.query('SELECT inventaris_id AS id, nama_barang FROM dbo.inventaris WHERE inventaris_id = $1', [
          id.data.id,
        ])
      ).rows[0];
      if (!existing) return null;
      await c.query('DELETE FROM dbo.inventaris WHERE inventaris_id = $1', [id.data.id]);
      return existing;
    });

    if (!deleted) {
      res.status(404).json({ message: 'Barang inventaris tidak ditemukan' });
      return;
    }

    res.json({ message: 'Barang inventaris dihapus', data: deleted });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

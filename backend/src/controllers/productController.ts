import { Request, Response } from 'express';
import pool, { withTx } from '../config/db';
import { createProductSchema } from '../validators/productSchema';

const isStaff = (req: Request): boolean => req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';

interface ProductRow {
  id: string;
  nama_barang: string;
  deskripsi_barang: string;
  harga_jual: number;
  stok: number;
}

// Pengunjung hanya tahu tersedia atau tidak. Jumlah stok hanya untuk Admin dan SuperAdmin.
const toDto = ({ stok, ...rest }: ProductRow, staff: boolean) => ({
  ...rest,
  tersedia: stok > 0,
  ...(staff ? { stok } : {}),
});

// GET /products  (publik) - katalog produk, yang stoknya habis ditandai tersedia: false
export const listProducts = async (req: Request, res: Response): Promise<void> => {
  const staff = isStaff(req);

  try {
    const r = await pool.query<ProductRow>(
      `SELECT product_id AS id, nama_barang, deskripsi_barang, harga_jual, stok
       FROM products
       ORDER BY nama_barang
       LIMIT 500`
    );
    res.json({ data: r.rows.map((row) => toDto(row, staff)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// POST /products  (Admin, SuperAdmin)
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  const body = createProductSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { nama_barang, deskripsi_barang, harga_jual, stok } = body.data;

  try {
    const actor = { id: req.user!.id, role: req.user!.role, email: req.user!.email, ip: req.ip ?? '0.0.0.0' };
    const created = await withTx(actor, async (c) => {
      const r = await c.query<ProductRow>(
        `INSERT INTO products (nama_barang, deskripsi_barang, harga_jual, stok)
         VALUES ($1, $2, $3, $4)
         RETURNING product_id AS id, nama_barang, deskripsi_barang, harga_jual, stok`,
        [nama_barang, deskripsi_barang, harga_jual, stok]
      );
      return r.rows[0];
    });

    res.status(201).json({ message: 'Produk berhasil ditambahkan', data: toDto(created, true) });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ message: 'Nama produk sudah dipakai' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
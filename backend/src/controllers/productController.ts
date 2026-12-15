import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isUniqueError } from '../config/db';
import {
  idParamSchema,
  createProductSchema,
  updateProductSchema,
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from '../validators/productSchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const PRODUCT_SELECT = `
  SELECT produk_id AS id,
         nama_barang,
         kategori,
         '' AS specs,
         COALESCE(deskripsi_barang, '') AS deskripsi_barang,
         CAST(harga_jual AS INT) AS harga_jual,
         CAST(stok AS INT) AS stok,
         COALESCE(satuan, 'Pcs') AS satuan,
         COALESCE(image_url, '') AS image_url,
         is_active,
         CAST(CASE WHEN is_active = 1 AND stok > 0 THEN 1 ELSE 0 END AS BIT) AS tersedia
  FROM dbo.produk`;

const ORDER_FROM = `
  FROM dbo.pesanan_order po
  LEFT JOIN dbo.pesanan_order_item poi ON poi.order_id = po.order_id
  LEFT JOIN dbo.produk p ON p.produk_id = poi.product_id
  LEFT JOIN dbo.users u ON u.user_id = po.customer_id
  LEFT JOIN dbo.admin a ON a.admin_id = po.confirmed_by`;

const ORDER_COLS = `
  po.order_id AS id,
  po.order_code,
  COALESCE(u.full_name, 'Pelanggan') AS customer_name,
  COALESCE(u.no_whatsapp, '') AS customer_phone,
  COALESCE(p.nama_barang, '-') AS nama_barang,
  COALESCE(p.kategori, 'Umum') AS kategori,
  CAST(COALESCE(poi.qty, 1) AS INT) AS qty,
  CAST(COALESCE(poi.harga_satuan, po.total_harga) AS INT) AS harga_satuan,
  CAST(po.total_harga AS INT) AS total_harga,
  po.status,
  po.created_date AS created_at,
  po.confirmed_by AS confirmed_by_id,
  COALESCE(a.full_name, '') AS confirmed_by_name,
  CASE WHEN a.admin_id IS NULL THEN '' WHEN a.is_owner = 1 THEN 'Owner' ELSE 'Staff' END AS confirmed_by_role,
  CASE WHEN po.confirmed_by IS NOT NULL THEN po.updated_at ELSE NULL END AS confirmed_at`;

// GET /products
export const listProducts = async (req: Request, res: Response): Promise<void> => {
  const isStaff = req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
  const showAll = isStaff && req.query.all === 'true';
  try {
    const r = await pool.query(
      `${PRODUCT_SELECT}
       WHERE deleted_at IS NULL
         ${showAll ? '' : 'AND is_active = 1'}
       ORDER BY is_active DESC, nama_barang ASC`
    );
    res.json({
      data: r.rows.map((p) => ({ ...p, is_active: Boolean(p.is_active), tersedia: Boolean(p.tersedia) })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// POST /products
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  const body = createProductSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { nama_barang, kategori, deskripsi_barang, harga_jual, stok, satuan, image_url, is_active } = body.data;
  const newId = crypto.randomUUID();

  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.produk (produk_id, nama_barang, kategori, deskripsi_barang, harga_jual, stok, satuan, image_url, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [newId, nama_barang, kategori, deskripsi_barang, harga_jual, stok, satuan, image_url, is_active ?? true]
      );
      return (await c.query(`${PRODUCT_SELECT} WHERE produk_id = $1`, [newId])).rows[0];
    });
    res.status(201).json({ message: 'Produk berhasil ditambahkan', data: created });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama produk sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /products/:id
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateProductSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  const allowed = ['nama_barang', 'kategori', 'deskripsi_barang', 'harga_jual', 'stok', 'satuan', 'image_url', 'is_active'] as const;
  const fields = allowed
    .filter((k) => body.data[k] !== undefined)
    .map((k) => [k, body.data[k]] as const);

  if (fields.length === 0) {
    res.status(400).json({ message: 'Tidak ada kolom valid untuk diperbarui' });
    return;
  }

  const sets = fields.map(([col], i) => `${col} = $${i + 2}`).join(', ');
  const values = fields.map(([, v]) => v);

  try {
    const updated = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.produk SET ${sets}, updated_at = dbo.now_wib() WHERE produk_id = $1 AND deleted_at IS NULL`,
        [id.data.id, ...values]
      );
      if (upd.rowCount === 0) return null;
      return (await c.query(`${PRODUCT_SELECT} WHERE produk_id = $1`, [id.data.id])).rows[0] ?? null;
    });
    if (!updated) {
      res.status(404).json({ message: 'Produk tidak ditemukan' });
      return;
    }
    res.json({ message: 'Produk berhasil diperbarui', data: updated });
  } catch (err: any) {
    if (isUniqueError(err)) {
      res.status(409).json({ message: 'Nama produk sudah terdaftar' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// DELETE /products/:id (soft delete)
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }

  try {
    const deleted = await withTx(actorOf(req), async (c) => {
      const existing = (
        await c.query('SELECT produk_id AS id, nama_barang FROM dbo.produk WHERE produk_id = $1 AND deleted_at IS NULL', [
          id.data.id,
        ])
      ).rows[0];
      if (!existing) return null;
      await c.query(
        'UPDATE dbo.produk SET is_active = 0, deleted_at = dbo.now_wib(), updated_at = dbo.now_wib() WHERE produk_id = $1',
        [id.data.id]
      );
      return existing;
    });
    if (!deleted) {
      res.status(404).json({ message: 'Produk tidak ditemukan' });
      return;
    }
    res.json({ message: 'Produk berhasil dihapus (soft delete)', data: deleted });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const ORDER_CREATE_ERRORS: Record<string, [number, string]> = {
  INVALID_QTY: [400, 'Jumlah pesanan harus antara 1 sampai 99'],
  PRODUCT_NOT_FOUND: [404, 'Produk tidak ditemukan'],
  PRODUCT_INACTIVE: [409, 'Produk sedang dinonaktifkan'],
  INSUFFICIENT_STOCK: [409, 'Stok produk tidak mencukupi'],
  OUT_OF_STOCK: [409, 'Stok produk tidak mencukupi'],
  CUSTOMER_NOT_FOUND: [401, 'Akun customer tidak aktif'],
};

// POST /products/orders
export const createProductOrder = async (req: Request, res: Response): Promise<void> => {
  const body = createOrderSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { product_id, qty } = body.data;
  const userId = req.user!.id;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const r = await c.query(
        'EXEC dbo.sp_create_pesanan_order @customer_id = $1, @product_id = $2, @qty = $3',
        [userId, product_id, qty]
      );
      const row = r.rows[0];
      if (row.result !== 'SUCCESS') {
        const mapped = ORDER_CREATE_ERRORS[row.result] ?? [409, 'Pesanan produk gagal diproses'];
        return { error: mapped as readonly [number, string] };
      }

      const orderRes = await c.query(`SELECT ${ORDER_COLS} ${ORDER_FROM} WHERE po.order_id = $1`, [row.out_order_id]);
      const prodRes = await c.query(`${PRODUCT_SELECT} WHERE produk_id = $1`, [product_id]);
      return { order: orderRes.rows[0], product: prodRes.rows[0] };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }

    res.status(201).json({
      message: 'Pesanan produk berhasil dibuat',
      data: out,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

function buildOrderWhere(q: {
  status: string;
  kategori: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const conditions: string[] = [];
  const params: unknown[] = [];
  const add = (val: unknown) => {
    params.push(val);
    return `$${params.length}`;
  };

  if (q.status !== 'all') conditions.push(`po.status = ${add(q.status)}`);
  if (q.kategori !== 'all') conditions.push(`p.kategori = ${add(q.kategori)}`);
  if (q.search) {
    const p = add(`%${q.search}%`);
    conditions.push(`(po.order_code LIKE ${p} OR u.full_name LIKE ${p} OR u.no_whatsapp LIKE ${p} OR p.nama_barang LIKE ${p})`);
  }
  if (q.startDate) conditions.push(`CAST(po.created_date AS DATE) >= CAST(${add(q.startDate)} AS DATE)`);
  if (q.endDate) conditions.push(`CAST(po.created_date AS DATE) <= CAST(${add(q.endDate)} AS DATE)`);

  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

// GET /products/orders/export
export const exportProductOrders = async (req: Request, res: Response): Promise<void> => {
  const q = listOrdersQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const { where, params } = buildOrderWhere(q.data);
  try {
    const r = await pool.query(
      `SELECT ${ORDER_COLS} ${ORDER_FROM} ${where} ORDER BY po.created_date DESC`,
      params
    );
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /products/orders
export const listProductOrders = async (req: Request, res: Response): Promise<void> => {
  const q = listOrdersQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const { page, limit } = q.data;
  const { where, params } = buildOrderWhere(q.data);

  try {
    const summarySql = `
      SELECT COUNT(*) AS total_orders,
             COALESCE(SUM(CASE WHEN po.status <> 'dibatalkan' THEN COALESCE(poi.qty, 0) ELSE 0 END), 0) AS total_qty,
             COALESCE(SUM(CASE WHEN po.status = 'selesai' THEN po.total_harga ELSE 0 END), 0) AS total_revenue,
             SUM(CASE WHEN po.status = 'pending' THEN 1 ELSE 0 END) AS pending_count
      ${ORDER_FROM} ${where}`;

    const offsetParam = `$${params.length + 1}`;
    const limitParam = `$${params.length + 2}`;
    const listSql = `
      SELECT ${ORDER_COLS}
      ${ORDER_FROM} ${where}
      ORDER BY po.created_date DESC, po.order_id
      OFFSET ${offsetParam} ROWS FETCH NEXT ${limitParam} ROWS ONLY`;

    const [sumRes, listRes] = await Promise.all([
      pool.query(summarySql, params),
      pool.query(listSql, [...params, (page - 1) * limit, limit]),
    ]);

    const s = sumRes.rows[0];
    const total = Number(s?.total_orders || 0);

    res.json({
      data: listRes.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        totalOrders: total,
        totalQty: Number(s?.total_qty || 0),
        totalRevenue: Number(s?.total_revenue || 0),
        pendingCount: Number(s?.pending_count || 0),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /products/orders/:id/status
export const updateProductOrderStatus = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateOrderStatusSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const nextStatus = body.data.status;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      if (nextStatus === 'selesai' || nextStatus === 'dibatalkan') {
        const spRes = await c.query(
          'EXEC dbo.sp_update_pesanan_order_status @order_id = $1, @next_status = $2, @admin_id = $3',
          [id.data.id, nextStatus, adminId]
        );
        const code = spRes.rows[0]?.result;
        if (code === 'NOT_FOUND') return { error: [404, 'Pesanan produk tidak ditemukan'] as const };
        if (code === 'ALREADY_CANCELLED') {
          return { error: [409, 'Pesanan yang sudah dibatalkan tidak dapat diaktifkan kembali'] as const };
        }
        if (code !== 'SUCCESS' && code !== 'NO_CHANGE') {
          return { error: [409, 'Status pesanan tidak dapat diperbarui'] as const };
        }
      } else {
        const ord = (await c.query('SELECT status FROM dbo.pesanan_order WHERE order_id = $1', [id.data.id])).rows[0];
        if (!ord) return { error: [404, 'Pesanan produk tidak ditemukan'] as const };
        if (ord.status === 'dibatalkan') {
          return { error: [409, 'Pesanan yang sudah dibatalkan tidak dapat diaktifkan kembali'] as const };
        }
        await c.query(
          `UPDATE dbo.pesanan_order SET status = 'pending', confirmed_by = NULL, updated_at = dbo.now_wib() WHERE order_id = $1`,
          [id.data.id]
        );
      }

      const fresh = (await c.query(`SELECT ${ORDER_COLS} ${ORDER_FROM} WHERE po.order_id = $1`, [id.data.id])).rows[0];
      return { order: fresh };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }
    res.json({ message: 'Status pesanan produk diperbarui', data: out.order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

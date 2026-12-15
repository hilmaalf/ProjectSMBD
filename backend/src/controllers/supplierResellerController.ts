import { Request, Response } from 'express';
import crypto from 'crypto';
import pool, { withTx, isFkError } from '../config/db';
import {
  idParamSchema,
  createSupplierSchema,
  updateSupplierSchema,
  createRestockSchema,
  createResellerSchema,
  updateResellerSchema,
  createResellerOrderSchema,
  updateResellerOrderStatusSchema,
} from '../validators/supplierResellerSchema';

const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

// ================= SUPPLIERS (dbo.supplier + dbo.transaksi tipe 'Restok') =================

const SUPPLIER_SELECT = `
  SELECT s.supplier_id AS id,
         s.nama_supplier,
         'produk' AS kategori,
         '' AS kontak_pic,
         s.no_telepon AS no_whatsapp,
         s.email,
         s.alamat,
         '' AS catatan,
         CAST(CASE WHEN s.status = 'Aktif' THEN 1 ELSE 0 END AS BIT) AS is_active,
         s.status,
         s.created_at,
         (SELECT COUNT(*) FROM dbo.transaksi t WHERE t.supplier_id = s.supplier_id AND t.tipe_transaksi = 'Restok' AND t.status <> 'Dibatalkan') AS total_restock,
         (SELECT COALESCE(SUM(t.kuantitas), 0) FROM dbo.transaksi t WHERE t.supplier_id = s.supplier_id AND t.tipe_transaksi = 'Restok' AND t.status <> 'Dibatalkan') AS total_unit_masuk
  FROM dbo.supplier s`;

export const listSuppliers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `${SUPPLIER_SELECT}
       ORDER BY CASE WHEN s.status = 'Aktif' THEN 0 ELSE 1 END, s.nama_supplier ASC`
    );
    res.json({ data: r.rows.map((row) => ({ ...row, is_active: Boolean(row.is_active) })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createSupplier = async (req: Request, res: Response): Promise<void> => {
  const body = createSupplierSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const newId = crypto.randomUUID();
  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.supplier (supplier_id, nama_supplier, no_telepon, email, alamat, status)
         VALUES ($1, $2, $3, $4, $5, 'Aktif')`,
        [newId, d.nama_supplier, d.no_whatsapp ?? '', d.email ?? '', d.alamat ?? '']
      );
      return (await c.query(`${SUPPLIER_SELECT} WHERE s.supplier_id = $1`, [newId])).rows[0];
    });
    res.status(201).json({ message: 'Supplier berhasil ditambahkan', data: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateSupplier = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateSupplierSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const nextStatus = d.is_active === undefined ? null : d.is_active ? 'Aktif' : 'Nonaktif';

  try {
    const updated = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.supplier
         SET nama_supplier = COALESCE($2, nama_supplier),
             no_telepon    = COALESCE($3, no_telepon),
             email         = COALESCE($4, email),
             alamat        = COALESCE($5, alamat),
             status        = COALESCE($6, status)
         WHERE supplier_id = $1`,
        [id.data.id, d.nama_supplier ?? null, d.no_whatsapp ?? null, d.email ?? null, d.alamat ?? null, nextStatus]
      );
      if (upd.rowCount === 0) return null;
      return (await c.query(`${SUPPLIER_SELECT} WHERE s.supplier_id = $1`, [id.data.id])).rows[0] ?? null;
    });
    if (!updated) {
      res.status(404).json({ message: 'Supplier tidak ditemukan' });
      return;
    }
    res.json({ message: 'Supplier berhasil diperbarui', data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const deleteSupplier = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  try {
    const deleted = await withTx(actorOf(req), async (c) => {
      const existing = (
        await c.query('SELECT supplier_id AS id, nama_supplier FROM dbo.supplier WHERE supplier_id = $1', [id.data.id])
      ).rows[0];
      if (!existing) return null;
      await c.query('DELETE FROM dbo.supplier WHERE supplier_id = $1', [id.data.id]);
      return existing;
    });
    if (!deleted) {
      res.status(404).json({ message: 'Supplier tidak ditemukan' });
      return;
    }
    res.json({ message: 'Supplier berhasil dihapus', data: deleted });
  } catch (err: any) {
    if (isFkError(err)) {
      res.status(409).json({ message: 'Supplier memiliki riwayat restok, nonaktifkan saja jika tidak digunakan' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const listRestocks = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `SELECT TOP 200
              t.transaksi_id AS id,
              t.nomor_nota AS restock_code,
              t.supplier_id,
              s.nama_supplier,
              'produk' AS supplier_kategori,
              'produk' AS target_type,
              t.produk_id AS product_id,
              NULL AS inventaris_id,
              COALESCE(p.nama_barang, '-') AS nama_barang,
              COALESCE(p.satuan, 'Pcs') AS satuan,
              CAST(t.kuantitas AS INT) AS qty,
              CAST(t.harga_satuan AS INT) AS harga_beli_satuan,
              CAST(t.total_harga AS INT) AS total_biaya,
              '' AS catatan,
              t.tanggal_transaksi AS created_at
       FROM dbo.transaksi t
       JOIN dbo.supplier s ON s.supplier_id = t.supplier_id
       LEFT JOIN dbo.produk p ON p.produk_id = t.produk_id
       WHERE t.tipe_transaksi = 'Restok'
       ORDER BY t.tanggal_transaksi DESC`
    );
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createRestock = async (req: Request, res: Response): Promise<void> => {
  const body = createRestockSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { supplier_id, product_id, inventaris_id, qty, harga_beli_satuan } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const sup = (
        await c.query('SELECT supplier_id, nama_supplier, status FROM dbo.supplier WHERE supplier_id = $1', [supplier_id])
      ).rows[0];
      if (!sup) return { error: [404, 'Supplier tidak ditemukan'] as const };
      if (sup.status !== 'Aktif') return { error: [409, 'Supplier sedang nonaktif'] as const };

      if (inventaris_id && !product_id) {
        const inv = (
          await c.query('SELECT inventaris_id, nama_barang, jumlah, satuan FROM dbo.inventaris WHERE inventaris_id = $1', [
            inventaris_id,
          ])
        ).rows[0];
        if (!inv) return { error: [404, 'Barang inventaris tidak ditemukan'] as const };
        await c.query('UPDATE dbo.inventaris SET jumlah = jumlah + $2 WHERE inventaris_id = $1', [inventaris_id, qty]);
        return {
          data: {
            id: crypto.randomUUID(),
            restock_code: `RST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            supplier_id,
            nama_supplier: sup.nama_supplier,
            target_type: 'inventaris',
            inventaris_id,
            nama_barang: inv.nama_barang,
            satuan: inv.satuan,
            qty,
            harga_beli_satuan,
            total_biaya: qty * harga_beli_satuan,
            stok_baru: Number(inv.jumlah) + qty,
          },
        };
      }

      if (!product_id) return { error: [400, 'Pilih produk untuk restok supplier'] as const };

      const cabangId = (await c.query('SELECT dbo.fn_default_cabang_id() AS id')).rows[0]?.id;
      const spRes = await c.query(
        `EXEC dbo.sp_create_transaksi
              @tipe_transaksi = 'Restok',
              @cabang_id = $1,
              @produk_id = $2,
              @supplier_id = $3,
              @admin_id = $4,
              @kuantitas = $5,
              @harga_satuan = $6,
              @diskon = 0,
              @metode_bayar = 'Transfer',
              @status_bayar = 'Lunas'`,
        [cabangId, product_id, supplier_id, adminId, qty, harga_beli_satuan]
      );
      const row = spRes.rows[0];
      if (row.result !== 'SUCCESS') {
        return { error: [409, 'Gagal mencatat restok produk'] as const };
      }

      const detail = (
        await c.query(
          `SELECT t.transaksi_id AS id, t.nomor_nota AS restock_code, t.supplier_id, s.nama_supplier,
                  'produk' AS target_type, t.produk_id AS product_id, p.nama_barang, p.satuan,
                  CAST(t.kuantitas AS INT) AS qty, CAST(t.harga_satuan AS INT) AS harga_beli_satuan,
                  CAST(t.total_harga AS INT) AS total_biaya, CAST(p.stok AS INT) AS stok_baru,
                  t.tanggal_transaksi AS created_at
           FROM dbo.transaksi t
           JOIN dbo.supplier s ON s.supplier_id = t.supplier_id
           JOIN dbo.produk p ON p.produk_id = t.produk_id
           WHERE t.transaksi_id = $1`,
          [row.out_transaksi_id]
        )
      ).rows[0];
      return { data: detail };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }
    res.status(201).json({ message: 'Restok dari supplier berhasil dicatat dan stok bertambah', data: out.data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// ================= RESELLERS (dbo.reseller + dbo.transaksi tipe 'Reseller') =================

const RESELLER_SELECT = `
  SELECT rs.reseller_id AS id,
         rs.nama_reseller,
         rs.nama_reseller AS nama_toko,
         rs.no_whatsapp,
         rs.alamat AS kota,
         rs.alamat,
         0 AS diskon_persen,
         CAST(CASE WHEN rs.status = 'Aktif' THEN 1 ELSE 0 END AS BIT) AS is_active,
         rs.status,
         rs.created_at,
         (SELECT COUNT(*) FROM dbo.transaksi t WHERE t.reseller_id = rs.reseller_id AND t.tipe_transaksi = 'Reseller' AND t.status <> 'Dibatalkan') AS total_orders,
         (SELECT COALESCE(SUM(t.total_harga), 0) FROM dbo.transaksi t WHERE t.reseller_id = rs.reseller_id AND t.tipe_transaksi = 'Reseller' AND t.status = 'Selesai') AS total_belanja
  FROM dbo.reseller rs`;

export const listResellers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `${RESELLER_SELECT}
       ORDER BY CASE WHEN rs.status = 'Aktif' THEN 0 ELSE 1 END, rs.nama_reseller ASC`
    );
    res.json({ data: r.rows.map((row) => ({ ...row, is_active: Boolean(row.is_active) })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createReseller = async (req: Request, res: Response): Promise<void> => {
  const body = createResellerSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const newId = crypto.randomUUID();
  try {
    const created = await withTx(actorOf(req), async (c) => {
      await c.query(
        `INSERT INTO dbo.reseller (reseller_id, nama_reseller, no_whatsapp, alamat, status)
         VALUES ($1, $2, $3, $4, 'Aktif')`,
        [newId, d.nama_reseller, d.no_whatsapp ?? '', d.kota ?? '']
      );
      return (await c.query(`${RESELLER_SELECT} WHERE rs.reseller_id = $1`, [newId])).rows[0];
    });
    res.status(201).json({ message: 'Reseller berhasil ditambahkan', data: created });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateReseller = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateResellerSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const d = body.data;
  const nextStatus = d.is_active === undefined ? null : d.is_active ? 'Aktif' : 'Nonaktif';

  try {
    const updated = await withTx(actorOf(req), async (c) => {
      const upd = await c.query(
        `UPDATE dbo.reseller
         SET nama_reseller = COALESCE($2, nama_reseller),
             no_whatsapp   = COALESCE($3, no_whatsapp),
             alamat        = COALESCE($4, alamat),
             status        = COALESCE($5, status)
         WHERE reseller_id = $1`,
        [id.data.id, d.nama_reseller ?? null, d.no_whatsapp ?? null, d.kota ?? null, nextStatus]
      );
      if (upd.rowCount === 0) return null;
      return (await c.query(`${RESELLER_SELECT} WHERE rs.reseller_id = $1`, [id.data.id])).rows[0] ?? null;
    });
    if (!updated) {
      res.status(404).json({ message: 'Reseller tidak ditemukan' });
      return;
    }
    res.json({ message: 'Data reseller berhasil diperbarui', data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const deleteReseller = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  try {
    const deleted = await withTx(actorOf(req), async (c) => {
      const existing = (
        await c.query('SELECT reseller_id AS id, nama_reseller FROM dbo.reseller WHERE reseller_id = $1', [id.data.id])
      ).rows[0];
      if (!existing) return null;
      await c.query('DELETE FROM dbo.reseller WHERE reseller_id = $1', [id.data.id]);
      return existing;
    });
    if (!deleted) {
      res.status(404).json({ message: 'Reseller tidak ditemukan' });
      return;
    }
    res.json({ message: 'Reseller berhasil dihapus', data: deleted });
  } catch (err: any) {
    if (isFkError(err)) {
      res.status(409).json({ message: 'Reseller memiliki riwayat order, nonaktifkan saja jika tidak bermitra lagi' });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const listResellerOrders = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `SELECT TOP 200
              t.transaksi_id AS id,
              t.nomor_nota AS order_code,
              t.reseller_id,
              rs.nama_reseller,
              rs.nama_reseller AS nama_toko,
              0 AS diskon_persen,
              t.produk_id AS product_id,
              p.nama_barang,
              p.satuan,
              CAST(t.kuantitas AS INT) AS qty,
              CAST(t.harga_satuan AS INT) AS harga_satuan,
              CAST(t.total_harga AS INT) AS total_harga,
              LOWER(t.status) AS status,
              '' AS catatan,
              t.tanggal_transaksi AS created_at
       FROM dbo.transaksi t
       JOIN dbo.reseller rs ON rs.reseller_id = t.reseller_id
       JOIN dbo.produk p ON p.produk_id = t.produk_id
       WHERE t.tipe_transaksi = 'Reseller'
       ORDER BY t.tanggal_transaksi DESC`
    );
    res.json({ data: r.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const createResellerOrder = async (req: Request, res: Response): Promise<void> => {
  const body = createResellerOrderSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { reseller_id, product_id, qty, harga_satuan } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const rs = (
        await c.query('SELECT reseller_id, nama_reseller, status FROM dbo.reseller WHERE reseller_id = $1', [reseller_id])
      ).rows[0];
      if (!rs) return { error: [404, 'Reseller tidak ditemukan'] as const };
      if (rs.status !== 'Aktif') return { error: [409, 'Reseller sedang nonaktif'] as const };

      const prod = (
        await c.query('SELECT produk_id, nama_barang, CAST(harga_jual AS INT) AS harga_jual, CAST(stok AS INT) AS stok, satuan FROM dbo.produk WHERE produk_id = $1', [
          product_id,
        ])
      ).rows[0];
      if (!prod) return { error: [404, 'Produk tidak ditemukan'] as const };
      if (prod.stok < qty) {
        return { error: [409, `Stok tidak mencukupi (tersisa ${prod.stok} ${prod.satuan})`] as const };
      }

      const unitPrice = harga_satuan !== undefined ? harga_satuan : prod.harga_jual;
      const cabangId = (await c.query('SELECT dbo.fn_default_cabang_id() AS id')).rows[0]?.id;

      const spRes = await c.query(
        `EXEC dbo.sp_create_transaksi
              @tipe_transaksi = 'Reseller',
              @cabang_id = $1,
              @produk_id = $2,
              @reseller_id = $3,
              @admin_id = $4,
              @kuantitas = $5,
              @harga_satuan = $6,
              @diskon = 0,
              @metode_bayar = 'Transfer',
              @status_bayar = 'Lunas'`,
        [cabangId, product_id, reseller_id, adminId, qty, unitPrice]
      );
      const row = spRes.rows[0];
      if (row.result === 'OUT_OF_STOCK') {
        return { error: [409, 'Stok produk tidak mencukupi'] as const };
      }
      if (row.result !== 'SUCCESS') {
        return { error: [409, 'Gagal membuat order reseller'] as const };
      }

      const detail = (
        await c.query(
          `SELECT t.transaksi_id AS id, t.nomor_nota AS order_code, t.reseller_id,
                  rs.nama_reseller, rs.nama_reseller AS nama_toko,
                  t.produk_id AS product_id, p.nama_barang, p.satuan,
                  CAST(t.kuantitas AS INT) AS qty, CAST(t.harga_satuan AS INT) AS harga_satuan,
                  CAST(t.total_harga AS INT) AS total_harga, LOWER(t.status) AS status,
                  '' AS catatan, t.tanggal_transaksi AS created_at
           FROM dbo.transaksi t
           JOIN dbo.reseller rs ON rs.reseller_id = t.reseller_id
           JOIN dbo.produk p ON p.produk_id = t.produk_id
           WHERE t.transaksi_id = $1`,
          [row.out_transaksi_id]
        )
      ).rows[0];
      return { data: detail };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }
    res.status(201).json({ message: 'Order reseller berhasil dibuat dan stok produk diperbarui', data: out.data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

export const updateResellerOrderStatus = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const body = updateResellerOrderStatusSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const statusMap: Record<string, string> = {
    pending: 'Pending',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
  };
  const nextDbStatus = statusMap[body.data.status] ?? 'Selesai';

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const ord = (
        await c.query(
          `SELECT transaksi_id AS id, nomor_nota AS order_code, produk_id, CAST(kuantitas AS INT) AS qty, status
           FROM dbo.transaksi WITH (UPDLOCK, ROWLOCK)
           WHERE transaksi_id = $1 AND tipe_transaksi = 'Reseller'`,
          [id.data.id]
        )
      ).rows[0];
      if (!ord) return { error: [404, 'Order reseller tidak ditemukan'] as const };
      if (ord.status === nextDbStatus) return { order: { id: ord.id, order_code: ord.order_code, status: body.data.status } };

      if (ord.status !== 'Dibatalkan' && nextDbStatus === 'Dibatalkan') {
        await c.query('UPDATE dbo.produk SET stok = stok + $2, updated_at = dbo.now_wib() WHERE produk_id = $1', [
          ord.produk_id,
          ord.qty,
        ]);
      } else if (ord.status === 'Dibatalkan' && nextDbStatus !== 'Dibatalkan') {
        const prod = (
          await c.query('SELECT CAST(stok AS INT) AS stok FROM dbo.produk WITH (UPDLOCK, ROWLOCK) WHERE produk_id = $1', [
            ord.produk_id,
          ])
        ).rows[0];
        if (!prod || prod.stok < ord.qty) {
          return { error: [409, 'Stok produk tidak mencukupi untuk mengaktifkan order kembali'] as const };
        }
        await c.query('UPDATE dbo.produk SET stok = stok - $2, updated_at = dbo.now_wib() WHERE produk_id = $1', [
          ord.produk_id,
          ord.qty,
        ]);
      }

      await c.query('UPDATE dbo.transaksi SET status = $2 WHERE transaksi_id = $1', [id.data.id, nextDbStatus]);
      return { order: { id: ord.id, order_code: ord.order_code, status: body.data.status } };
    });

    if ('error' in out && out.error) {
      res.status(out.error[0]).json({ message: out.error[1] });
      return;
    }
    res.json({ message: 'Status order reseller diperbarui', data: out.order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

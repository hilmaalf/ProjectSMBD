import { Request, Response } from 'express';
import pool, { errorText, withTx } from '../config/db';
import { dateQuerySchema, createQueueSchema, idParamSchema } from '../validators/queueSchema';

const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const isStaff = (req: Request): boolean => req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
const nomor = (n: number): string => `Q-${String(n).padStart(3, '0')}`;
const missingBranchScheduleSchema = (err: unknown): boolean => {
  const message = errorText(err).toLowerCase();
  return message.includes('hari_operasional') || message.includes('fn_is_branch_bookable_date');
};
const branchScheduleMigrationMessage =
  'Database belum diperbarui untuk jadwal per cabang. Jalankan branch-operating-days-migration.sql di SSMS.';

const META_SQL = `
  SELECT CONVERT(VARCHAR(10), d.tanggal, 23) AS tanggal,
         c.cabang_id AS branch_id,
         c.nama_cabang,
         dbo.fn_isodow(d.tanggal) AS isodow,
         dbo.fn_is_branch_bookable_date(d.tanggal, c.cabang_id) AS buka,
         CAST(CASE
           WHEN dbo.fn_is_branch_bookable_date(d.tanggal, c.cabang_id) = 1
                AND (d.tanggal <> CAST(dbo.now_wib() AS DATE)
                     OR (CAST(dbo.now_wib() AS TIME(0)) >= s.jam_buka AND CAST(dbo.now_wib() AS TIME(0)) < s.jam_tutup))
           THEN 1 ELSE 0
         END AS BIT) AS buka_sekarang,
         CASE
           WHEN s.tanggal_tutup = d.tanggal THEN COALESCE(NULLIF(s.alasan_tutup, ''), 'Tanggal ini ditutup')
           WHEN s.status_buka = 'Tutup' THEN 'Penerimaan antrean sedang ditutup'
           WHEN c.is_active = 0 THEN 'Cabang sedang nonaktif'
           WHEN NOT EXISTS (
             SELECT 1 FROM STRING_SPLIT(REPLACE(c.hari_operasional, ' ', ''), ',')
             WHERE value = CAST(dbo.fn_isodow(d.tanggal) AS VARCHAR(2))
           ) THEN 'Bukan hari operasional'
           WHEN d.tanggal = CAST(dbo.now_wib() AS DATE)
                AND (CAST(dbo.now_wib() AS TIME(0)) < s.jam_buka OR CAST(dbo.now_wib() AS TIME(0)) >= s.jam_tutup)
           THEN 'Di luar jam operasional'
           ELSE NULL
         END AS alasan_tutup,
         CONVERT(VARCHAR(5), s.jam_buka, 108) AS jam_buka,
         CONVERT(VARCHAR(5), s.jam_tutup, 108) AS jam_tutup,
         dbo.fn_block_minutes() AS menit_per_blok
  FROM (SELECT COALESCE(TRY_CAST($1 AS DATE), CAST(dbo.now_wib() AS DATE)) AS tanggal) d
  CROSS JOIN dbo.setting_operasional s
  LEFT JOIN dbo.cabang c ON c.cabang_id = COALESCE(TRY_CAST($2 AS UNIQUEIDENTIFIER), dbo.fn_default_cabang_id())
  WHERE s.setting_id = 1`;

// GET /queues/slots
export const getSlots = async (req: Request, res: Response): Promise<void> => {
  const q = dateQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }

  try {
    const meta = (await pool.query(META_SQL, [q.data.tanggal ?? null, q.data.branch_id ?? null])).rows[0];
    if (!meta) {
      res.status(503).json({ message: 'Pengaturan operasional belum diisi' });
      return;
    }
    const customerId = req.user?.role === 'User' ? req.user.id : null;
    const slots = await pool.query(
      `SELECT blok,
              CONVERT(VARCHAR(5), jam_mulai, 108) AS jam_mulai,
              CONVERT(VARCHAR(5), jam_selesai, 108) AS jam_selesai,
              status,
              is_mine
       FROM dbo.fn_slots(CAST($1 AS DATE), $2, TRY_CAST($3 AS UNIQUEIDENTIFIER), TRY_CAST($4 AS UNIQUEIDENTIFIER))
       ORDER BY blok`,
      [meta.tanggal, isStaff(req), customerId, meta.branch_id ?? null]
    );
    const branchOpen = Boolean(meta.buka);

    res.json({
      tanggal: meta.tanggal,
      branch_id: meta.branch_id ?? null,
      nama_cabang: meta.nama_cabang ?? null,
      hari: HARI[meta.isodow],
      buka: Boolean(meta.buka),
      buka_sekarang: Boolean(meta.buka_sekarang),
      alasan_tutup: meta.alasan_tutup,
      jam_buka: meta.jam_buka,
      jam_tutup: meta.jam_tutup,
      menit_per_blok: meta.menit_per_blok,
      data: slots.rows.map((s) => ({
        ...s,
        status: branchOpen ? s.status : 'ditutup',
        is_mine: Boolean(s.is_mine),
      })),
    });
  } catch (err) {
    console.error(err);
    if (missingBranchScheduleSchema(err)) {
      res.status(503).json({ message: branchScheduleMigrationMessage });
      return;
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/live
export const getLive = async (req: Request, res: Response): Promise<void> => {
  const q = dateQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const staff = isStaff(req);
  const customerId = req.user?.role === 'User' ? req.user.id : null;

  try {
    const meta = (await pool.query(META_SQL, [q.data.tanggal ?? null, q.data.branch_id ?? null])).rows[0];
    if (!meta) {
      res.status(503).json({ message: 'Pengaturan operasional belum diisi' });
      return;
    }

    const rows = (
      await pool.query(
        `SELECT v.booking_id, v.queue_number, v.blok_waktu AS blok_awal, v.jumlah_blok, v.status, v.queue_order,
                v.treatment_name, v.nama_depan, v.cabang_id AS branch_id, v.nama_cabang,
                v.karyawan_id AS barber_id, v.nama_karyawan AS nama_kapster,
                CONVERT(VARCHAR(5), v.jam_mulai, 108) AS jam_mulai,
                CONVERT(VARCHAR(5), v.jam_selesai, 108) AS jam_selesai,
                CAST(CASE WHEN v.user_id IS NOT NULL AND v.user_id = TRY_CAST($2 AS UNIQUEIDENTIFIER) THEN 1 ELSE 0 END AS BIT) AS is_mine,
                COALESCE(u.full_name, b.nama_walkin) AS nama_lengkap,
                COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
                b.sumber, b.skip AS skip_count, CAST(b.harga AS INT) AS harga, b.started_at, b.finished_at, t.durasi
         FROM dbo.v_live_queue v
         JOIN dbo.booking b ON b.booking_id = v.booking_id
         JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
         LEFT JOIN dbo.users u ON u.user_id = b.user_id
         WHERE v.tanggal = CAST($1 AS DATE)
           AND (TRY_CAST($3 AS UNIQUEIDENTIFIER) IS NULL OR v.cabang_id = TRY_CAST($3 AS UNIQUEIDENTIFIER))
         ORDER BY v.blok_waktu`,
        [meta.tanggal, customerId, meta.branch_id ?? null]
      )
    ).rows;

    const data = rows.map((r) => ({
      ...(staff || r.is_mine ? { id: r.booking_id } : {}),
      nomor: nomor(r.queue_number),
      blok: r.blok_awal,
      jumlah_blok: r.jumlah_blok,
      nama: staff ? r.nama_lengkap : r.nama_depan,
      treatment: r.treatment_name,
      branch_id: r.branch_id ?? null,
      nama_cabang: r.nama_cabang ?? null,
      barber_id: r.barber_id ?? null,
      nama_kapster: r.nama_kapster ?? null,
      jam_mulai: r.jam_mulai,
      jam_selesai: r.jam_selesai,
      status: r.status,
      urutan: r.queue_order,
      is_mine: Boolean(r.is_mine),
      harga: r.harga,
      durasi: r.durasi,
      ...(staff
        ? {
            no_whatsapp: r.no_whatsapp,
            sumber: r.sumber,
            skip_count: r.skip_count,
            started_at: r.started_at,
            finished_at: r.finished_at,
          }
        : {}),
    }));

    res.json({
      tanggal: meta.tanggal,
      branch_id: meta.branch_id ?? null,
      nama_cabang: meta.nama_cabang ?? null,
      hari: HARI[meta.isodow],
      buka: Boolean(meta.buka),
      buka_sekarang: Boolean(meta.buka_sekarang),
      alasan_tutup: meta.alasan_tutup,
      jam_buka: meta.jam_buka,
      jam_tutup: meta.jam_tutup,
      data,
    });
  } catch (err) {
    console.error(err);
    if (missingBranchScheduleSchema(err)) {
      res.status(503).json({ message: branchScheduleMigrationMessage });
      return;
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const BOOKING_ERRORS: Record<string, [number, string]> = {
  NOT_CONFIGURED: [503, 'Pengaturan operasional belum diisi'],
  CUSTOMER_NOT_FOUND: [401, 'Akun tidak ditemukan atau sudah nonaktif'],
  INVALID_OWNER: [400, 'Data pemilik antrean tidak valid'],
  DATE_CLOSED: [409, 'Tanggal tersebut tutup, silakan pilih tanggal lain'],
  OUT_OF_WINDOW: [400, 'Tanggal di luar jadwal pemesanan'],
  TREATMENT_INACTIVE: [404, 'Treatment tidak ditemukan atau tidak aktif'],
  BLOCK_INVALID: [400, 'Blok waktu tidak valid'],
  BARBER_INVALID: [400, 'Kapster tidak ditemukan atau tidak aktif di cabang ini'],
  EXCEEDS_CLOSING: [400, 'Blok melewati jam tutup'],
  SLOT_PASSED: [409, 'Blok waktu sudah terlewat atau kurang dari 15 menit lagi'],
  ALREADY_BOOKED: [409, 'Kamu sudah punya antrean di tanggal tersebut'],
  SLOT_TAKEN: [409, 'Blok waktu sudah terisi, silakan pilih blok lain'],
};

// POST /queues
export const createQueue = async (req: Request, res: Response): Promise<void> => {
  const body = createQueueSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { treatment_id, tanggal, blok, branch_id, barber_id } = body.data;
  const user = req.user!;
  const ip = req.ip ?? '0.0.0.0';

  try {
    const out = await withTx({ id: user.id, role: user.role, email: user.email, ip }, async (c) => {
      const branchOpen = Boolean(
        (
          await c.query(
            `SELECT dbo.fn_is_branch_bookable_date(
                      CAST($1 AS DATE),
                      COALESCE(TRY_CAST($2 AS UNIQUEIDENTIFIER), dbo.fn_default_cabang_id())
                    ) AS buka`,
            [tanggal, branch_id ?? null]
          )
        ).rows[0]?.buka
      );
      if (!branchOpen) return { result: 'DATE_CLOSED' as const };

      const r = await c.query(
        `EXEC dbo.sp_assign_queue
              @user_id = $1,
              @treatment_id = $2,
              @tanggal = $3,
              @blok = $4,
              @sumber = 'Website',
              @admin_id = NULL,
              @nama_walkin = NULL,
              @whatsapp_walkin = NULL,
              @cabang_id = $5,
              @karyawan_id = $6`,
        [user.id, treatment_id, tanggal, blok, branch_id ?? null, barber_id ?? null]
      );
      const row = r.rows[0];
      if (row.result !== 'SUCCESS') return { result: row.result as string };

      const d = await c.query(
        `SELECT booking_id AS id, queue_number, CONVERT(VARCHAR(10), tanggal, 23) AS tanggal, blok_waktu AS blok,
                cabang_id AS branch_id, nama_cabang, karyawan_id AS barber_id, nama_karyawan AS nama_kapster,
                CONVERT(VARCHAR(5), jam_mulai, 108) AS jam_mulai,
                CONVERT(VARCHAR(5), jam_selesai, 108) AS jam_selesai,
                treatment_name AS treatment
         FROM dbo.v_live_queue
         WHERE booking_id = $1`,
        [row.out_booking_id]
      );
      return { result: 'SUCCESS', data: d.rows[0] };
    });

    if (out.result === 'SUCCESS' && 'data' in out) {
      res.status(201).json({
        message: 'Berhasil mengambil antrean',
        data: { ...out.data, nomor: nomor(out.data.queue_number) },
      });
      return;
    }
    const mapped = BOOKING_ERRORS[out.result];
    if (mapped) {
      res.status(mapped[0]).json({ message: mapped[1], code: out.result });
      return;
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

const CANCEL_ERRORS: Record<string, [number, string]> = {
  NOT_FOUND: [404, 'Antrean tidak ditemukan'],
  INVALID_TRANSITION: [409, 'Hanya antrean berstatus Menunggu yang bisa dibatalkan'],
  TOO_LATE: [409, 'Antrean tidak bisa dibatalkan setelah blok waktunya dimulai'],
};

// DELETE /queues/:id
export const cancelQueue = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  const user = req.user!;
  const ip = req.ip ?? '0.0.0.0';

  try {
    const result: string = await withTx({ id: user.id, role: user.role, email: user.email, ip }, async (c) => {
      // Trigger tr_booking_notify di SQL Server otomatis mencatat notifikasi Telegram saat status berubah ke 'Batal'
      const r = await c.query(
        `EXEC dbo.sp_update_queue_status @booking_id = $1, @aksi = 'batal', @admin_id = NULL, @user_id = $2`,
        [id.data.id, user.id]
      );
      return r.rows[0]?.result as string;
    });

    if (result === 'SUCCESS') {
      res.json({ message: 'Antrean berhasil dibatalkan' });
      return;
    }
    const mapped = CANCEL_ERRORS[result];
    if (mapped) {
      res.status(mapped[0]).json({ message: mapped[1], code: result });
      return;
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
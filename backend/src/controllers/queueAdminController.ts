import { Request, Response } from 'express';
import pool, { withTx } from '../config/db';
import {
  manualQueueSchema,
  statusSchema,
  operationalSchema,
  fromQuerySchema,
  idParamSchema,
} from '../validators/queueSchema';

const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const nomor = (n: number): string => `Q-${String(n).padStart(3, '0')}`;
const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

const BOOKING_DETAIL_SQL = `
  SELECT b.booking_id AS id,
         CONVERT(VARCHAR(10), b.tanggal_booking, 23) AS tanggal,
         b.queue_number,
         b.status,
         COALESCE(u.full_name, b.nama_walkin) AS nama,
         COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
         t.nama_treatment AS treatment,
         b.cabang_id AS branch_id,
         c.nama_cabang,
         b.karyawan_id AS barber_id,
         k.nama_karyawan AS nama_kapster,
         CONVERT(VARCHAR(5), dbo.fn_block_start(b.blok_waktu), 108) AS jam_mulai,
         CONVERT(VARCHAR(5), dbo.fn_block_end(b.blok_waktu + b.jumlah_blok - 1), 108) AS jam_selesai
  FROM dbo.booking b
  JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
  LEFT JOIN dbo.users u ON u.user_id = b.user_id
  LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
  LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id`;

const withNomor = <T extends { queue_number: number }>(rows: T[]) =>
  rows.map(({ queue_number, ...rest }) => ({ nomor: nomor(queue_number), ...rest }));

const MANUAL_ERRORS: Record<string, [number, string]> = {
  NOT_CONFIGURED: [503, 'Pengaturan operasional belum diisi'],
  CUSTOMER_NOT_FOUND: [404, 'Akun customer tidak ditemukan atau nonaktif'],
  INVALID_OWNER: [400, 'Data pemilik antrean tidak valid'],
  DATE_CLOSED: [409, 'Tanggal tersebut tutup, pilih tanggal lain'],
  OUT_OF_WINDOW: [400, 'Tanggal di luar jadwal pemesanan (maksimal sampai akhir minggu depan)'],
  TREATMENT_INACTIVE: [404, 'Treatment tidak ditemukan atau tidak aktif'],
  BLOCK_INVALID: [400, 'Blok waktu tidak valid'],
  BARBER_INVALID: [400, 'Kapster tidak ditemukan atau tidak aktif di cabang ini'],
  EXCEEDS_CLOSING: [400, 'Treatment ini butuh beberapa blok dan melewati jam tutup, pilih blok yang lebih awal'],
  SLOT_PASSED: [409, 'Blok waktu sudah selesai'],
  ALREADY_BOOKED: [409, 'Customer ini sudah punya antrean di tanggal tersebut'],
  SLOT_TAKEN: [409, 'Blok waktu sudah terisi (atau bentrok dengan antrean multi-blok)'],
};

class WalkInReplacementRollbackError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

// POST /queues/manual
export const createManualQueue = async (req: Request, res: Response): Promise<void> => {
  const body = manualQueueSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { tanggal, blok, treatment_id, branch_id, barber_id, customer_id, nama, no_whatsapp } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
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
              @sumber = 'Manual',
              @admin_id = $5,
              @nama_walkin = $6,
              @whatsapp_walkin = $7,
              @cabang_id = $8,
              @karyawan_id = $9`,
        [
          customer_id ?? null,
          treatment_id,
          tanggal,
          blok,
          adminId,
          customer_id ? null : nama ?? null,
          customer_id ? null : no_whatsapp ?? null,
          branch_id ?? null,
          barber_id ?? null,
        ]
      );
      const row = r.rows[0];
      if (row.result !== 'SUCCESS') return { result: row.result as string };

      const d = await c.query(
        `SELECT v.booking_id AS id, v.queue_number, CONVERT(VARCHAR(10), v.tanggal, 23) AS tanggal,
                v.blok_waktu AS blok, v.jumlah_blok,
                v.cabang_id AS branch_id, v.nama_cabang, v.karyawan_id AS barber_id, v.nama_karyawan AS nama_kapster,
                CONVERT(VARCHAR(5), v.jam_mulai, 108) AS jam_mulai,
                CONVERT(VARCHAR(5), v.jam_selesai, 108) AS jam_selesai,
                v.treatment_name AS treatment, COALESCE(u.full_name, b.nama_walkin) AS nama
         FROM dbo.v_live_queue v
         JOIN dbo.booking b ON b.booking_id = v.booking_id
         LEFT JOIN dbo.users u ON u.user_id = b.user_id
         WHERE v.booking_id = $1`,
        [row.out_booking_id]
      );
      return { result: 'SUCCESS', data: d.rows[0] };
    });

    if (out.result === 'SUCCESS' && 'data' in out) {
      const { queue_number, ...rest } = out.data;
      res.status(201).json({ message: 'Antrean manual berhasil dibuat', data: { nomor: nomor(queue_number), ...rest } });
      return;
    }
    const mapped = MANUAL_ERRORS[out.result];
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

// POST /queues/unfinished/:id/walk-in
export const replaceUnfinishedWithWalkIn = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  const body = manualQueueSchema.safeParse(req.body);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }

  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const source = (
        await c.query(
          `SELECT b.status, b.treatment_id, b.cabang_id,
                  CAST(CASE
                    WHEN b.tanggal_booking < CAST(dbo.now_wib() AS DATE)
                     AND b.status IN ('Menunggu', 'Dipanggil', 'Dilayani')
                    THEN 1 ELSE 0
                  END AS BIT) AS can_replace
           FROM dbo.booking b WITH (UPDLOCK, ROWLOCK)
           WHERE b.booking_id = $1`,
          [id.data.id]
        )
      ).rows[0];

      if (!source) return { result: 'SOURCE_NOT_FOUND' as const };
      if (!source.can_replace) return { result: 'SOURCE_NOT_UNFINISHED' as const };

      const today = (
        await c.query(
          `SELECT CAST(CASE WHEN TRY_CAST($1 AS DATE) = CAST(dbo.now_wib() AS DATE) THEN 1 ELSE 0 END AS BIT) AS is_today`,
          [body.data.tanggal]
        )
      ).rows[0]?.is_today;
      if (!today) return { result: 'NOT_TODAY' as const };

      const targetBranchId = body.data.branch_id ?? source.cabang_id;
      const branchOpen = Boolean(
        (
          await c.query(
            `SELECT dbo.fn_is_branch_bookable_date(
                      CAST($1 AS DATE),
                      COALESCE(TRY_CAST($2 AS UNIQUEIDENTIFIER), dbo.fn_default_cabang_id())
                    ) AS buka`,
            [body.data.tanggal, targetBranchId]
          )
        ).rows[0]?.buka
      );
      if (!branchOpen) return { result: 'DATE_CLOSED' as const };

      const createRes = await c.query(
        `EXEC dbo.sp_assign_queue
              @user_id = NULL,
              @treatment_id = $1,
              @tanggal = $2,
              @blok = $3,
              @sumber = 'Manual',
              @admin_id = $4,
              @nama_walkin = $5,
              @whatsapp_walkin = $6,
              @cabang_id = $7,
              @karyawan_id = $8`,
        [
          body.data.treatment_id,
          body.data.tanggal,
          body.data.blok,
          adminId,
          body.data.nama,
          body.data.no_whatsapp,
          targetBranchId,
          body.data.barber_id ?? null,
        ]
      );
      const createResult = createRes.rows[0]?.result as string;
      if (createResult !== 'SUCCESS') return { result: createResult };

      const replacementId = createRes.rows[0].out_booking_id;
      const cancelRes = await c.query(
        `EXEC dbo.sp_update_queue_status @booking_id = $1, @aksi = 'batal', @admin_id = $2, @user_id = NULL`,
        [id.data.id, adminId]
      );
      const cancelResult = cancelRes.rows[0]?.result as string;
      if (cancelResult !== 'SUCCESS') throw new WalkInReplacementRollbackError(cancelResult || 'CANCEL_FAILED');

      const replacement = await c.query(`${BOOKING_DETAIL_SQL} WHERE b.booking_id = $1`, [replacementId]);
      if (!replacement.rows[0]) throw new WalkInReplacementRollbackError('REPLACEMENT_NOT_FOUND');

      return { result: 'SUCCESS' as const, data: withNomor(replacement.rows)[0] };
    });

    if (out.result === 'SUCCESS' && 'data' in out) {
      res.status(201).json({
        message: 'Antrean walk-in dibuat. Detail booking lama tetap tersimpan dengan status Batal.',
        data: { replacement: out.data, replaced_booking_id: id.data.id },
      });
      return;
    }

    const conversionErrors: Record<string, [number, string]> = {
      SOURCE_NOT_FOUND: [404, 'Booking lama tidak ditemukan'],
      SOURCE_NOT_UNFINISHED: [409, 'Booking lama sudah ditangani atau bukan antrean tanggal lalu'],
      NOT_TODAY: [400, 'Antrean walk-in pengganti hanya dapat dibuat untuk hari ini'],
      ...MANUAL_ERRORS,
    };
    const mapped = conversionErrors[out.result];
    if (mapped) {
      res.status(mapped[0]).json({ message: mapped[1], code: out.result });
      return;
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  } catch (err) {
    if (err instanceof WalkInReplacementRollbackError) {
      res.status(409).json({
        message: 'Booking lama berubah; antrean walk-in tidak jadi dibuat. Muat ulang antrean dan coba lagi.',
        code: err.code,
      });
      return;
    }
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// PATCH /queues/:id/status
export const updateQueueStatus = async (req: Request, res: Response): Promise<void> => {
  const id = idParamSchema.safeParse(req.params);
  const body = statusSchema.safeParse(req.body);
  if (!id.success) {
    res.status(400).json({ message: id.error.issues[0].message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const aksi = body.data.aksi as string;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const booking = await c.query(
        `SELECT CAST(CASE WHEN tanggal_booking < CAST(dbo.now_wib() AS DATE) THEN 1 ELSE 0 END AS BIT) AS is_past
         FROM dbo.booking WITH (UPDLOCK, ROWLOCK)
         WHERE booking_id = $1`,
        [id.data.id]
      );
      if (!booking.rows[0]) return { result: 'NOT_FOUND' };
      if (booking.rows[0].is_past && aksi !== 'batal') return { result: 'NOT_TODAY' };

      const r = await c.query(
        `EXEC dbo.sp_update_queue_status @booking_id = $1, @aksi = $2, @admin_id = $3, @user_id = NULL`,
        [id.data.id, aksi, adminId]
      );
      const result: string = r.rows[0]?.result;
      if (result !== 'SUCCESS') return { result };

      const d = await c.query(
        `SELECT booking_id AS id, queue_number, status, queue_order AS urutan, skip AS skip_count
         FROM dbo.booking WHERE booking_id = $1`,
        [id.data.id]
      );
      return { result, data: d.rows[0] };
    });

    if (out.result === 'SUCCESS' && 'data' in out) {
      const { queue_number, ...rest } = out.data;
      res.json({ message: `Aksi ${aksi} berhasil`, data: { nomor: nomor(queue_number), ...rest } });
      return;
    }
    const errors: Record<string, [number, string]> = {
      NOT_FOUND: [404, 'Antrean tidak ditemukan'],
      INVALID_TRANSITION: [409, `Aksi ${aksi} tidak bisa dilakukan pada status antrean saat ini`],
      NOT_TODAY: [409, 'Antrean tanggal lalu hanya bisa dibatalkan atau diganti melalui input walk-in'],
      HAS_ACTIVE_SERVICE: [409, 'Masih ada antrean yang sedang dilayani, selesaikan dulu'],
    };
    const mapped = errors[out.result];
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

// POST /queues/operational
export const setOperational = async (req: Request, res: Response): Promise<void> => {
  const body = operationalSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { tanggal, buka, jenis, keterangan } = body.data;
  const adminId = req.user?.role === 'Admin' ? req.user.id : null;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const info = (
        await c.query(
          `SELECT dbo.fn_isodow(CAST($1 AS DATE)) AS isodow,
                  CAST(CASE WHEN CAST($1 AS DATE) < CAST(dbo.now_wib() AS DATE) THEN 1 ELSE 0 END AS BIT) AS lewat`,
          [tanggal]
        )
      ).rows[0];

      if (!buka && info.lewat) return { lewat: true as const };

      const spRes = await c.query(
        `EXEC dbo.sp_set_operational_date @tanggal = $1, @buka = $2, @alasan = $3, @admin_id = $4`,
        [tanggal, buka, keterangan ?? null, adminId]
      );
      const resCode = spRes.rows[0]?.result;
      if (resCode === 'PAST_DATE') return { lewat: true as const };

      if (buka) {
        const bisa = Boolean((await c.query('SELECT dbo.fn_is_bookable_date(CAST($1 AS DATE)) AS bisa', [tanggal])).rows[0]?.bisa);
        return { buka: true as const, berubah: resCode === 'OPENED', bisa, isodow: info.isodow };
      }

      const terdampak = await c.query(
        `${BOOKING_DETAIL_SQL}
         WHERE b.tanggal_booking = CAST($1 AS DATE) AND b.status IN ('Menunggu', 'Dipanggil')
         ORDER BY b.blok_waktu`,
        [tanggal]
      );
      return { buka: false as const, terdampak: terdampak.rows, isodow: info.isodow };
    });

    if ('lewat' in out) {
      res.status(400).json({ message: 'Tanggal yang sudah lewat tidak bisa ditutup' });
      return;
    }
    if (out.buka) {
      res.json({
        message: out.berubah ? 'Tanggal dibuka kembali' : 'Tanggal tersebut memang tidak ditutup',
        data: { tanggal, hari: HARI[out.isodow], bisa_dipesan: out.bisa },
      });
      return;
    }
    const terdampak = withNomor(out.terdampak ?? []);
    res.json({
      message: 'Tanggal ditutup, booking yang sudah ada tidak dibatalkan otomatis',
      data: {
        tanggal,
        hari: HARI[out.isodow],
        jenis: jenis ?? 'Manual',
        keterangan,
        jumlah_terdampak: terdampak.length,
        terdampak,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/operational
export const listClosedDates = async (req: Request, res: Response): Promise<void> => {
  const q = fromQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }

  try {
    const r = await pool.query(
      `SELECT CONVERT(VARCHAR(10), tanggal_tutup, 23) AS tanggal,
              dbo.fn_isodow(tanggal_tutup) AS isodow,
              'Manual' AS jenis,
              alasan_tutup AS keterangan
       FROM dbo.setting_operasional
       WHERE tanggal_tutup IS NOT NULL
         AND tanggal_tutup >= COALESCE(TRY_CAST($1 AS DATE), CAST(dbo.now_wib() AS DATE))
       ORDER BY tanggal_tutup`,
      [q.data.dari ?? null]
    );
    res.json({ data: r.rows.map(({ isodow, ...rest }) => ({ ...rest, hari: HARI[isodow] })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/unfinished
export const listUnfinished = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `SELECT TOP 500
              b.booking_id AS id,
              CONVERT(VARCHAR(10), b.tanggal_booking, 23) AS tanggal,
              b.queue_number,
              b.treatment_id,
              b.status,
              COALESCE(u.full_name, b.nama_walkin) AS nama,
              COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
              t.nama_treatment AS treatment,
              b.cabang_id AS branch_id,
              c.nama_cabang,
              b.karyawan_id AS barber_id,
              k.nama_karyawan AS nama_kapster,
              CONVERT(VARCHAR(5), dbo.fn_block_start(b.blok_waktu), 108) AS jam_mulai,
              CONVERT(VARCHAR(5), dbo.fn_block_end(b.blok_waktu + b.jumlah_blok - 1), 108) AS jam_selesai
       FROM dbo.booking b
       JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
       LEFT JOIN dbo.users u ON u.user_id = b.user_id
       LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
       LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id
       WHERE b.tanggal_booking < CAST(dbo.now_wib() AS DATE)
         AND b.status IN ('Menunggu', 'Dipanggil', 'Dilayani')
       ORDER BY b.tanggal_booking, b.blok_waktu`
    );
    res.json({ data: withNomor(r.rows) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/recap
export const getQueueRecap = async (req: Request, res: Response): Promise<void> => {
  const tanggal =
    typeof req.query.tanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.tanggal)
      ? req.query.tanggal
      : null;
  const daysRaw = Number(req.query.days ?? 1);
  const days = [1, 7, 30].includes(daysRaw) ? daysRaw : 1;
  const branchId =
    typeof req.query.branch_id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.query.branch_id)
      ? req.query.branch_id
      : null;

  try {
    const [settingRes, recapRes] = await Promise.all([
      pool.query(
        `SELECT CONVERT(VARCHAR(5), jam_buka, 108) AS jam_buka,
                CONVERT(VARCHAR(5), jam_tutup, 108) AS jam_tutup
         FROM dbo.setting_operasional
         WHERE setting_id = 1`
      ),
      pool.query(
        `SELECT b.booking_id AS id,
                b.queue_number,
                CONVERT(VARCHAR(10), b.tanggal_booking, 23) AS tanggal,
                COALESCE(u.full_name, b.nama_walkin, 'Pelanggan') AS nama,
                t.nama_treatment AS treatment,
                b.cabang_id AS branch_id,
                c.nama_cabang,
                b.karyawan_id AS barber_id,
                k.nama_karyawan AS nama_kapster,
                CONVERT(VARCHAR(5), dbo.fn_block_start(b.blok_waktu), 108) AS jam_mulai,
                CONVERT(VARCHAR(5), dbo.fn_block_end(b.blok_waktu + b.jumlah_blok - 1), 108) AS jam_selesai,
                CAST(b.harga AS INT) AS harga,
                b.status
         FROM dbo.booking b
         JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
         LEFT JOIN dbo.users u ON u.user_id = b.user_id
         LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
         LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id
         WHERE b.tanggal_booking BETWEEN DATEADD(DAY, -($2 - 1), COALESCE(TRY_CAST($1 AS DATE), CAST(dbo.now_wib() AS DATE)))
                                     AND COALESCE(TRY_CAST($1 AS DATE), CAST(dbo.now_wib() AS DATE))
           AND b.status = 'Selesai'
           AND (TRY_CAST($3 AS UNIQUEIDENTIFIER) IS NULL OR b.cabang_id = TRY_CAST($3 AS UNIQUEIDENTIFIER))
         ORDER BY b.tanggal_booking DESC, b.blok_waktu ASC`,
        [tanggal, days, branchId]
      ),
    ]);

    const setting = settingRes.rows[0];
    res.json({
      jam_buka: setting?.jam_buka || '08:00',
      jam_tutup: setting?.jam_tutup || '12:30',
      data: withNomor(recapRes.rows),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/export
export const exportQueues = async (req: Request, res: Response): Promise<void> => {
  const dari = typeof req.query.dari === 'string' ? req.query.dari : '';
  const sampai = typeof req.query.sampai === 'string' ? req.query.sampai : '';
  const branchId =
    typeof req.query.branch_id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.query.branch_id)
      ? req.query.branch_id
      : null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) {
    res.status(400).json({ message: 'Parameter dari dan sampai harus berformat YYYY-MM-DD' });
    return;
  }
  if (dari > sampai) {
    res.status(400).json({ message: 'Tanggal awal tidak boleh melebihi tanggal akhir' });
    return;
  }

  try {
    const r = await pool.query(
      `SELECT b.booking_id AS id,
              b.queue_number,
              CONVERT(VARCHAR(10), b.tanggal_booking, 23) AS tanggal,
              COALESCE(u.full_name, b.nama_walkin, 'Pelanggan') AS nama,
              COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
              t.nama_treatment AS treatment,
              c.nama_cabang,
              k.nama_karyawan AS nama_kapster,
              CAST(t.durasi AS INT) AS durasi,
              CAST(b.jumlah_blok AS INT) AS jumlah_blok,
              CONVERT(VARCHAR(5), dbo.fn_block_start(b.blok_waktu), 108) AS jam_mulai,
              CONVERT(VARCHAR(5), dbo.fn_block_end(b.blok_waktu + b.jumlah_blok - 1), 108) AS jam_selesai,
              CAST(b.harga AS INT) AS harga,
              b.status,
              b.sumber,
              CAST(b.skip AS INT) AS skip_count,
              b.started_at,
              b.finished_at
       FROM dbo.booking b
       JOIN dbo.treatment t ON t.treatment_id = b.treatment_id
       LEFT JOIN dbo.users u ON u.user_id = b.user_id
       LEFT JOIN dbo.cabang c ON c.cabang_id = b.cabang_id
       LEFT JOIN dbo.karyawan k ON k.karyawan_id = b.karyawan_id
       WHERE b.tanggal_booking BETWEEN CAST($1 AS DATE) AND CAST($2 AS DATE)
         AND (TRY_CAST($3 AS UNIQUEIDENTIFIER) IS NULL OR b.cabang_id = TRY_CAST($3 AS UNIQUEIDENTIFIER))
       ORDER BY b.tanggal_booking ASC, b.blok_waktu ASC, b.queue_order ASC`,
      [dari, sampai, branchId]
    );
    res.json({ data: withNomor(r.rows) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
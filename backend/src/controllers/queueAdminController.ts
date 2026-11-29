import { Request, Response } from 'express';
import pool, { withTx } from '../config/db';
import {
  manualQueueSchema,
  statusSchema,
  operationalSchema,
  fromQuerySchema,
  idParamSchema,
} from '../validators/queueSchema';

const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']; // indeks = ISODOW
const nomor = (n: number): string => `Q-${String(n).padStart(3, '0')}`;
const actorOf = (req: Request) => ({
  id: req.user!.id,
  role: req.user!.role,
  email: req.user!.email,
  ip: req.ip ?? '0.0.0.0',
});

// Satu antrean beserta data pemiliknya (dipakai daftar terdampak dan antrean tertinggal)
const BOOKING_DETAIL_SQL = `
  SELECT b.booking_id AS id, b.tanggal::text AS tanggal, b.queue_number, b.status,
         COALESCE(u.full_name, b.nama_walkin) AS nama,
         COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
         t.nama_treatment AS treatment,
         to_char(fn_block_start(b.blok_awal), 'HH24:MI') AS jam_mulai,
         to_char(fn_block_end(b.blok_awal + b.jumlah_blok - 1), 'HH24:MI') AS jam_selesai
  FROM bookings b
  JOIN treatments t ON t.treatment_id = b.treatment_id
  LEFT JOIN users u ON u.user_id = b.customer_id`;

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
  EXCEEDS_CLOSING: [400, 'Treatment ini butuh beberapa blok dan melewati jam tutup, pilih blok yang lebih awal'],
  SLOT_PASSED: [409, 'Blok waktu sudah selesai'],
  ALREADY_BOOKED: [409, 'Customer ini sudah punya antrean di tanggal tersebut'],
  SLOT_TAKEN: [409, 'Blok waktu sudah terisi (atau bentrok dengan antrean multi-blok)'],
};

// POST /queues/manual  (Admin, SuperAdmin) - antrean walk-in tanpa akun, atau untuk akun yang sudah ada
export const createManualQueue = async (req: Request, res: Response): Promise<void> => {
  const body = manualQueueSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { tanggal, blok, treatment_id, customer_id, nama, no_whatsapp } = body.data;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const r = await c.query(
        `SELECT * FROM sp_assign_queue($1::uuid, $2::uuid, $3::date, $4::int, 'Manual'::varchar,
                                       $5::uuid, $6::varchar, $7::varchar)`,
        [customer_id ?? null, treatment_id, tanggal, blok, req.user!.id, customer_id ? null : nama, customer_id ? null : no_whatsapp ?? null]
      );
      const row = r.rows[0];
      if (row.result !== 'SUCCESS') return { result: row.result as string };

      const d = await c.query(
        `SELECT v.booking_id AS id, v.queue_number, v.tanggal::text AS tanggal, v.blok_awal AS blok, v.jumlah_blok,
                to_char(v.jam_mulai, 'HH24:MI') AS jam_mulai, to_char(v.jam_selesai, 'HH24:MI') AS jam_selesai,
                v.treatment_name AS treatment, COALESCE(u.full_name, b.nama_walkin) AS nama
         FROM v_live_queue v
         JOIN bookings b ON b.booking_id = v.booking_id
         LEFT JOIN users u ON u.user_id = b.customer_id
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

// PATCH /queues/:id/status  (Admin, SuperAdmin)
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

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const r = await c.query(`SELECT sp_update_queue_status($1::uuid, $2::varchar, $3::uuid, NULL) AS result`, [
        id.data.id,
        aksi,
        req.user!.id,
      ]);
      const result: string = r.rows[0].result;
      if (result !== 'SUCCESS') return { result };

      const d = await c.query(
        `SELECT booking_id AS id, queue_number, status, queue_order AS urutan, skip_count
         FROM bookings WHERE booking_id = $1`,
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
      NOT_TODAY: [409, 'Hanya antrean hari ini yang bisa dipanggil atau di-skip'],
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

// POST /queues/operational  (Admin, SuperAdmin) - tutup atau buka kembali satu tanggal
export const setOperational = async (req: Request, res: Response): Promise<void> => {
  const body = operationalSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { tanggal, buka, jenis, keterangan } = body.data;

  try {
    const out = await withTx(actorOf(req), async (c) => {
      const info = (
        await c.query(
          `SELECT EXTRACT(ISODOW FROM $1::date)::int AS isodow, ($1::date < now_wib()::date) AS lewat`,
          [tanggal]
        )
      ).rows[0];

      if (buka) {
        const del = await c.query('DELETE FROM tanggal_tutup WHERE tanggal = $1::date RETURNING tanggal', [tanggal]);
        const bisa = (await c.query('SELECT fn_is_bookable_date($1::date) AS bisa', [tanggal])).rows[0].bisa;
        return { buka: true, berubah: del.rows.length > 0, bisa, isodow: info.isodow };
      }

      if (info.lewat) return { lewat: true };

      await c.query(
        `INSERT INTO tanggal_tutup (tanggal, jenis, keterangan, dibuat_oleh)
         VALUES ($1::date, $2, $3, $4::uuid)
         ON CONFLICT (tanggal) DO UPDATE
           SET jenis = EXCLUDED.jenis, keterangan = EXCLUDED.keterangan, dibuat_oleh = EXCLUDED.dibuat_oleh`,
        [tanggal, jenis ?? 'Manual', keterangan, req.user!.id]
      );
      // Booking yang sudah ada TIDAK dibatalkan; admin menghubungi customer ini sendiri
      const terdampak = await c.query(
        `${BOOKING_DETAIL_SQL}
         WHERE b.tanggal = $1::date AND b.status IN ('Menunggu', 'Dipanggil')
         ORDER BY b.blok_awal`,
        [tanggal]
      );
      return { buka: false, terdampak: terdampak.rows, isodow: info.isodow };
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

// GET /queues/operational?dari=YYYY-MM-DD  (Admin, SuperAdmin) - tanggal yang ditutup (default mulai hari ini)
export const listClosedDates = async (req: Request, res: Response): Promise<void> => {
  const q = fromQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }

  try {
    const r = await pool.query(
      `SELECT tanggal::text AS tanggal, EXTRACT(ISODOW FROM tanggal)::int AS isodow, jenis, keterangan
       FROM tanggal_tutup
       WHERE tanggal >= COALESCE($1::date, now_wib()::date)
       ORDER BY tanggal
       LIMIT 500`,
      [q.data.dari ?? null]
    );
    res.json({ data: r.rows.map(({ isodow, ...rest }) => ({ ...rest, hari: HARI[isodow] })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/unfinished  (Admin, SuperAdmin) - antrean tanggal lalu yang belum ditutup
export const listUnfinished = async (_req: Request, res: Response): Promise<void> => {
  try {
    const r = await pool.query(
      `${BOOKING_DETAIL_SQL}
       WHERE b.tanggal < now_wib()::date AND b.status IN ('Menunggu', 'Dipanggil', 'Dilayani')
       ORDER BY b.tanggal, b.blok_awal
       LIMIT 500`
    );
    res.json({ data: withNomor(r.rows) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};
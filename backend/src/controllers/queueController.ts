import { Request, Response } from 'express';
import pool, { withTx } from '../config/db';
import { dateQuerySchema, createQueueSchema, idParamSchema } from '../validators/queueSchema';

const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']; // indeks = ISODOW

const isStaff = (req: Request): boolean => req.user?.role === 'Admin' || req.user?.role === 'SuperAdmin';
const nomor = (n: number): string => `Q-${String(n).padStart(3, '0')}`;

// Info satu tanggal: buka atau tutup beserta alasannya, dan jam operasional
const META_SQL = `
  SELECT d.tanggal::text AS tanggal,
         EXTRACT(ISODOW FROM d.tanggal)::int AS isodow,
         fn_is_bookable_date(d.tanggal) AS buka,
         COALESCE(
           (SELECT t.keterangan FROM tanggal_tutup t WHERE t.tanggal = d.tanggal),
           CASE WHEN s.status = 'Tutup' THEN 'Penerimaan antrean sedang ditutup'
                WHEN NOT (EXTRACT(ISODOW FROM d.tanggal)::int::text
                          = ANY (string_to_array(replace(s.hari_operasional, ' ', ''), ',')))
                THEN 'Bukan hari operasional' END
         ) AS alasan_tutup,
         to_char(s.jam_buka, 'HH24:MI') AS jam_buka,
         to_char(s.jam_tutup, 'HH24:MI') AS jam_tutup,
         fn_block_minutes() AS menit_per_blok
  FROM (SELECT COALESCE($1::date, now_wib()::date) AS tanggal) d
  CROSS JOIN setting_operasional s
  WHERE s.setting_id = 1`;

// GET /queues/slots?tanggal=YYYY-MM-DD  (publik, tanpa tanggal = hari ini)
export const getSlots = async (req: Request, res: Response): Promise<void> => {
  const q = dateQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }

  try {
    const meta = (await pool.query(META_SQL, [q.data.tanggal ?? null])).rows[0];
    if (!meta) {
      res.status(503).json({ message: 'Pengaturan operasional belum diisi' });
      return;
    }
    const customerId = req.user?.role === 'User' ? req.user.id : null;
    const slots = await pool.query(
      `SELECT blok,
              to_char(jam_mulai, 'HH24:MI') AS jam_mulai,
              to_char(jam_selesai, 'HH24:MI') AS jam_selesai,
              status, is_mine
       FROM fn_slots($1::date, $2::boolean, $3::uuid) ORDER BY blok`,
      [meta.tanggal, isStaff(req), customerId]
    );

    res.json({
      tanggal: meta.tanggal,
      hari: HARI[meta.isodow],
      buka: meta.buka,
      alasan_tutup: meta.alasan_tutup,
      jam_buka: meta.jam_buka,
      jam_tutup: meta.jam_tutup,
      menit_per_blok: meta.menit_per_blok,
      data: slots.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
};

// GET /queues/live?tanggal=YYYY-MM-DD  (publik; admin dan superadmin mendapat data lengkap)
export const getLive = async (req: Request, res: Response): Promise<void> => {
  const q = dateQuerySchema.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.issues[0].message });
    return;
  }
  const staff = isStaff(req);
  const customerId = req.user?.role === 'User' ? req.user.id : null;

  try {
    const meta = (await pool.query(META_SQL, [q.data.tanggal ?? null])).rows[0];
    if (!meta) {
      res.status(503).json({ message: 'Pengaturan operasional belum diisi' });
      return;
    }

    const rows = (
      await pool.query(
        `SELECT v.booking_id, v.queue_number, v.blok_awal, v.jumlah_blok, v.status, v.queue_order,
                v.treatment_name, v.nama_depan,
                to_char(v.jam_mulai, 'HH24:MI') AS jam_mulai,
                to_char(v.jam_selesai, 'HH24:MI') AS jam_selesai,
                (v.customer_id IS NOT NULL AND v.customer_id = $2::uuid) AS is_mine,
                COALESCE(u.full_name, b.nama_walkin) AS nama_lengkap,
                COALESCE(u.no_whatsapp, b.whatsapp_walkin) AS no_whatsapp,
                b.sumber, b.skip_count
         FROM v_live_queue v
         JOIN bookings b ON b.booking_id = v.booking_id
         LEFT JOIN users u ON u.user_id = b.customer_id
         WHERE v.tanggal = $1::date
         ORDER BY v.blok_awal`,
        [meta.tanggal, customerId]
      )
    ).rows;

    const data = rows.map((r) => ({
      ...(staff || r.is_mine ? { id: r.booking_id } : {}),
      nomor: nomor(r.queue_number),
      blok: r.blok_awal,
      jumlah_blok: r.jumlah_blok,
      nama: staff ? r.nama_lengkap : r.nama_depan,
      treatment: r.treatment_name,
      jam_mulai: r.jam_mulai,
      jam_selesai: r.jam_selesai,
      status: r.status,
      urutan: r.queue_order,
      is_mine: r.is_mine,
      ...(staff ? { no_whatsapp: r.no_whatsapp, sumber: r.sumber, skip_count: r.skip_count } : {}),
    }));

    res.json({
      tanggal: meta.tanggal,
      hari: HARI[meta.isodow],
      buka: meta.buka,
      alasan_tutup: meta.alasan_tutup,
      jam_buka: meta.jam_buka,
      jam_tutup: meta.jam_tutup,
      data,
    });
  } catch (err) {
    console.error(err);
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
  NEEDS_CONSULTATION: [409, 'Treatment ini perlu konsultasi dengan admin terlebih dahulu'],
  BLOCK_INVALID: [400, 'Blok waktu tidak valid'],
  EXCEEDS_CLOSING: [400, 'Blok melewati jam tutup'],
  SLOT_PASSED: [409, 'Blok waktu sudah terlewat atau kurang dari 15 menit lagi'],
  ALREADY_BOOKED: [409, 'Kamu sudah punya antrean di tanggal tersebut'],
  SLOT_TAKEN: [409, 'Blok waktu sudah terisi, silakan pilih blok lain'],
};

// POST /queues  (Customer) - ambil antrean pada blok waktu tertentu
export const createQueue = async (req: Request, res: Response): Promise<void> => {
  const body = createQueueSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ message: body.error.issues[0].message });
    return;
  }
  const { treatment_id, tanggal, blok } = body.data;
  const user = req.user!;
  const ip = req.ip ?? '0.0.0.0';

  try {
    const out = await withTx({ id: user.id, role: user.role, email: user.email, ip }, async (c) => {
      const r = await c.query(
        'SELECT * FROM sp_assign_queue($1::uuid, $2::uuid, $3::date, $4::int, $5::varchar)',
        [user.id, treatment_id, tanggal, blok, 'Website']
      );
      const row = r.rows[0];
      if (row.result !== 'SUCCESS') return { result: row.result as string };

      const d = await c.query(
        `SELECT booking_id AS id, queue_number, tanggal::text AS tanggal, blok_awal AS blok,
                to_char(jam_mulai, 'HH24:MI') AS jam_mulai, to_char(jam_selesai, 'HH24:MI') AS jam_selesai,
                treatment_name AS treatment
         FROM v_live_queue WHERE booking_id = $1`,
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

// DELETE /queues/:id  (Customer) - batalkan antrean sendiri. Baris tidak dihapus, statusnya menjadi Batal.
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
      const r = await c.query(`SELECT sp_update_queue_status($1::uuid, 'batal', NULL, $2::uuid) AS result`, [
        id.data.id,
        user.id,
      ]);
      return r.rows[0].result;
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
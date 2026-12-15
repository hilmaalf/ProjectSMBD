import 'dotenv/config';
import pool, { withTx } from '../config/db';
import { buatNotifikasiHarian } from './jadwalNotifikasi';

const TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? '';
const INTERVAL_MS = 5000;
const BATCH_SIZE = 10;
const MAX_COBA = 5;

if (!TOKEN) {
  console.error('[bot] TELEGRAM_BOT_TOKEN belum diisi di .env');
  process.exit(1);
}

interface PendingNotif {
  notifikasi_id: string;
  tujuan: string;
  isi_pesan: string;
}

async function kirimTelegram(chatId: string, teks: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: teks }),
      signal: AbortSignal.timeout(10000),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    return data.ok ? null : data.description ?? `HTTP ${res.status}`;
  } catch (err) {
    return err instanceof Error ? err.message : 'Gagal menghubungi Telegram';
  }
}

async function prosesAntrian(): Promise<void> {
  await withTx(
    { role: 'System', email: 'telegram-worker@studiocukur.local', ip: '127.0.0.1' },
    async (c) => {
      const { rows } = await c.query<PendingNotif>(
        'EXEC dbo.sp_claim_pending_notifications @max_coba = $1, @batch_size = $2',
        [MAX_COBA, BATCH_SIZE]
      );

      for (const n of rows) {
        const error = await kirimTelegram(n.tujuan, n.isi_pesan);
        await c.query(
          'EXEC dbo.sp_mark_notification_result @notifikasi_id = $1, @error_msg = $2, @max_coba = $3',
          [n.notifikasi_id, error, MAX_COBA]
        );
        if (error !== null) {
          console.error(`[bot] gagal kirim ${n.notifikasi_id}: ${error}`);
        }
      }
    }
  );
}

let timer: NodeJS.Timeout | undefined;
let berhenti = false;
let terakhirJadwal = 0;

async function loop(): Promise<void> {
  if (Date.now() - terakhirJadwal >= 60000) {
    terakhirJadwal = Date.now();
    try {
      await buatNotifikasiHarian();
    } catch (err) {
      console.error('[bot] gagal membuat notifikasi harian:', err);
    }
  }

  try {
    await prosesAntrian();
  } catch (err) {
    console.error('[bot] gagal memproses notifikasi:', err);
  }
  if (!berhenti) timer = setTimeout(loop, INTERVAL_MS);
}

async function matikan(signal: string): Promise<void> {
  console.log(`[bot] ${signal} diterima, berhenti...`);
  berhenti = true;
  if (timer) clearTimeout(timer);
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', () => void matikan('SIGINT'));
process.on('SIGTERM', () => void matikan('SIGTERM'));

console.log('[bot] worker notifikasi Telegram berjalan');
void loop();
import pool from '../config/db';

// Rekap dikirim sekian menit setelah jam tutup (setting_operasional.jam_tutup)
const TUNDA_REKAP_MENIT = 60;

// Dipanggil berkala oleh telegramWorker — memanfaatkan stored procedure SQL Server sp_generate_daily_recap_notif
export async function buatNotifikasiHarian(): Promise<void> {
  await pool.query('EXEC dbo.sp_generate_daily_recap_notif @tunda_menit = $1', [TUNDA_REKAP_MENIT]);
}
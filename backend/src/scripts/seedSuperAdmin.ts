import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool, { withTx } from '../config/db';

async function main(): Promise<void> {
  const email = (process.env.SUPERADMIN_EMAIL || '').trim().toLowerCase();
  const name = (process.env.SUPERADMIN_NAME || 'Super Admin').trim();
  const password = process.env.SUPERADMIN_PASSWORD || '';

  if (!email.includes('@')) throw new Error('SUPERADMIN_EMAIL belum diisi di .env');
  if (password.length < 8) throw new Error('SUPERADMIN_PASSWORD minimal 8 karakter');

  const hash = await bcrypt.hash(password, 12);
  const action = await withTx(
    { role: 'System', email: 'seed@studiocukur.local', ip: '127.0.0.1' },
    async (client) => {
      const existing = await client.query<{ super_admin_id: string }>(
        'SELECT TOP (1) super_admin_id FROM dbo.super_admin WHERE email = $1',
        [email]
      );

      if (existing.rows.length > 0) {
        await client.query(
          `UPDATE dbo.super_admin
           SET full_name = $2,
               password_hash = $3,
               is_active = 1,
               password_changed_at = dbo.now_wib()
           WHERE super_admin_id = $1`,
          [existing.rows[0].super_admin_id, name, hash]
        );
        return 'diperbarui';
      }

      await client.query(
        `INSERT INTO dbo.super_admin
           (full_name, email, password_hash, is_active, password_changed_at)
         VALUES ($1, $2, $3, 1, dbo.now_wib())`,
        [name, email, hash]
      );
      return 'dibuat';
    }
  );

  console.log(`SuperAdmin ${action}: ${email}`);
}

main()
  .catch((e) => {
    console.error('Gagal:', e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
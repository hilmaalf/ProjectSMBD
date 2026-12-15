import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool, { withTx } from '../config/db';
import { normalizePhone } from '../validators/authSchema';

async function main(): Promise<void> {
  const username = (process.env.ADMIN_USERNAME || 'owner_fahmi').trim().toLowerCase();
  const fullName = (process.env.ADMIN_NAME || 'Fahmi').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const whatsappRaw = (process.env.ADMIN_WHATSAPP || '081548340065').trim();
  const noWhatsapp = normalizePhone(whatsappRaw);
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email.includes('@')) throw new Error('ADMIN_EMAIL belum diisi di .env');
  if (password.length < 8) throw new Error('ADMIN_PASSWORD minimal 8 karakter di .env');

  const hash = await bcrypt.hash(password, 12);
  const action = await withTx(
    { role: 'System', email: 'seed@studiocukur.local', ip: '127.0.0.1' },
    async (client) => {
      const owner = await client.query<{ admin_id: string }>(
        'SELECT TOP (1) admin_id FROM dbo.admin WHERE is_owner = 1'
      );
      const ownerId = owner.rows[0]?.admin_id;

      if (ownerId) {
        const conflict = await client.query(
          `SELECT TOP (1) admin_id
           FROM dbo.admin
           WHERE (email = $1 OR username = $2) AND admin_id <> $3`,
          [email, username, ownerId]
        );
        if (conflict.rows.length > 0) {
          throw new Error('ADMIN_EMAIL atau ADMIN_USERNAME sudah digunakan akun admin lain');
        }
      }

      const existing = ownerId
        ? owner
        : await client.query<{ admin_id: string }>(
            `SELECT TOP (1) admin_id
             FROM dbo.admin
             WHERE email = $1 OR username = $2
             ORDER BY CASE WHEN email = $1 THEN 0 ELSE 1 END`,
            [email, username]
          );
      const existingId = existing.rows[0]?.admin_id;

      const superAdmin = await client.query<{ id: string }>(
        'SELECT TOP (1) super_admin_id AS id FROM dbo.super_admin WHERE is_active = 1'
      );
      const superAdminId = superAdmin.rows[0]?.id ?? null;

      if (existingId) {
        await client.query(
          `UPDATE dbo.admin
           SET username = $2,
               full_name = $3,
               email = $4,
               no_whatsapp = $5,
               password_hash = $6,
               super_admin_id = COALESCE(super_admin_id, $7),
               is_owner = 1,
               is_active = 1,
               password_changed_at = dbo.now_wib()
           WHERE admin_id = $1`,
          [existingId, username, fullName, email, noWhatsapp, hash, superAdminId]
        );
        return 'diperbarui';
      }

      await client.query(
        `INSERT INTO dbo.admin
           (username, full_name, email, no_whatsapp, password_hash, role,
            super_admin_id, is_owner, is_active, password_changed_at)
         VALUES ($1, $2, $3, $4, $5, 'Admin', $6, 1, 1, dbo.now_wib())`,
        [username, fullName, email, noWhatsapp, hash, superAdminId]
      );
      return 'dibuat';
    }
  );

  console.log(`Owner Admin ${action}: ${email} (@${username})`);
}

main()
  .catch((e) => {
    console.error('Gagal:', e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());


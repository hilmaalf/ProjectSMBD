import crypto from 'crypto';
import { DbClient } from '../config/db';

export type ResetOwner = 'User' | 'Admin';
export const OWNER_COLUMN: Record<ResetOwner, string> = { User: 'user_id', Admin: 'admin_id' };
export const sha256 = (v: string): string => crypto.createHash('sha256').update(v).digest('hex');

export async function buatTokenReset(
  c: DbClient,
  owner: ResetOwner,
  id: string,
  menit: number
): Promise<string> {
  const kolom = OWNER_COLUMN[owner];
  const token = crypto.randomBytes(32).toString('hex');

  await c.query(
    `UPDATE dbo.password_reset SET used_at = dbo.now_wib() WHERE ${kolom} = $1 AND used_at IS NULL`,
    [id]
  );
  await c.query(
    `INSERT INTO dbo.password_reset (${kolom}, token_hash, expires_at)
     VALUES ($1, $2, DATEADD(MINUTE, $3, dbo.now_wib()))`,
    [id, sha256(token), menit]
  );
  return token;
}
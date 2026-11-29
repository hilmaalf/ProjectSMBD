import { Pool, PoolClient, types } from 'pg';
import 'dotenv/config';

types.setTypeParser(1700, (v: string) => parseFloat(v));

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 10,                       
  connectionTimeoutMillis: 5000, 
  idleTimeoutMillis: 30000,
  statement_timeout: 15000,       
});

pool.on('error', (err) => console.error('Error pada koneksi database (idle):', err.message));

export interface Actor {
  id?: string | null; 
  role: string;    
  email: string;
  ip: string;
}

export async function withTx<T>(
  actor: Actor,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `SELECT set_config('app.user_id', $1, true),
              set_config('app.user_role', $2, true),
              set_config('app.user_email', $3, true),
              set_config('app.ip_address', $4, true)`,
      [actor.id ?? '', actor.role, actor.email, actor.ip]
    );
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
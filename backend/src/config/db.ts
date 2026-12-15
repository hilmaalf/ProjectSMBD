import sql from 'mssql';
import 'dotenv/config';

export interface QueryResult<T = any> {
  rows: T[];
  rowCount: number;
}

export interface DbClient {
  query<T = any>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
}

export interface Actor {
  id?: string | null;
  role: string;
  email: string;
  ip: string;
}

const useEncrypt =
  process.env.DB_ENCRYPT === 'true' ||
  (process.env.DB_ENCRYPT !== 'false' && process.env.NODE_ENV === 'production');

const trustServerCertificate = process.env.DB_TRUST_CERT !== 'false';
const instanceName = (process.env.DB_INSTANCE ?? '').trim() || undefined;

const mssqlConfig: sql.config | string = process.env.DATABASE_URL
  ? process.env.DATABASE_URL
  : {
      server: process.env.DB_HOST || 'localhost',
      ...(instanceName ? {} : { port: Number(process.env.DB_PORT) || 1433 }),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'studio_cukur',
      options: {
        encrypt: useEncrypt,
        trustServerCertificate,
        ...(instanceName ? { instanceName } : {}),
      },
      pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
      },
      connectionTimeout: 10000,
      requestTimeout: 15000,
    };

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export async function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    const p =
      typeof mssqlConfig === 'string'
        ? new sql.ConnectionPool(mssqlConfig)
        : new sql.ConnectionPool(mssqlConfig);
    p.on('error', (err) => console.error('Error pada koneksi SQL Server:', err.message));
    poolPromise = p.connect().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

function bindAndRewrite(request: sql.Request, text: string, params: unknown[] = []): string {
  params.forEach((val, idx) => {
    const name = `p${idx + 1}`;
    if (val === undefined || val === null) {
      request.input(name, sql.NVarChar(sql.MAX), null);
    } else if (typeof val === 'boolean') {
      request.input(name, sql.Bit, val ? 1 : 0);
    } else if (typeof val === 'number') {
      if (Number.isInteger(val)) {
        request.input(name, sql.Int, val);
      } else {
        request.input(name, sql.Float, val);
      }
    } else if (val instanceof Date) {
      request.input(name, sql.DateTime2, val);
    } else {
      request.input(name, sql.NVarChar(sql.MAX), String(val));
    }
  });
  return text.replace(/\$(\d+)/g, '@p$1');
}

async function execRequest<T = any>(
  request: sql.Request,
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const rewritten = bindAndRewrite(request, text, params);
  const res = await request.query<T>(rewritten);
  const rows = (res.recordset ?? []) as T[];
  const affected = res.rowsAffected?.[0] ?? rows.length;
  return { rows, rowCount: affected };
}

const pool = {
  async query<T = any>(text: string, params?: unknown[]): Promise<QueryResult<T>> {
    const p = await getPool();
    return execRequest<T>(p.request(), text, params);
  },

  async end(): Promise<void> {
    if (poolPromise) {
      const p = await poolPromise;
      await p.close();
      poolPromise = null;
    }
  },
};

export async function withTx<T>(
  actor: Actor,
  fn: (client: DbClient) => Promise<T>
): Promise<T> {
  const p = await getPool();
  const tx = new sql.Transaction(p);
  await tx.begin();

  const client: DbClient = {
    query<R = any>(text: string, params?: unknown[]): Promise<QueryResult<R>> {
      return execRequest<R>(new sql.Request(tx), text, params);
    },
  };

  try {
    await client.query(
      `EXEC dbo.sp_set_actor_context @user_id = $1, @user_role = $2, @user_email = $3, @ip_address = $4`,
      [actor.id ?? null, actor.role, actor.email, actor.ip]
    );
    const result = await fn(client);
    await tx.commit();
    return result;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      // Abaikan jika transaksi sudah di-rollback oleh trigger/XACT_ABORT SQL Server
    }
    throw err;
  }
}

export async function ensureCompatibilitySchema(): Promise<void> {
  // Skema SQL Server dikelola lewat skrip SSMS; saat startup verifikasi koneksi dan tabel wajib
  await pool.query('SELECT TOP 1 setting_id FROM dbo.setting_operasional');
  await pool.query('SELECT TOP 0 image_url FROM dbo.produk');
  await pool.query('SELECT TOP 0 review_id FROM dbo.review');
  try {
    await pool.query('SELECT TOP 0 hari_operasional FROM dbo.cabang');
    await pool.query(
      'SELECT dbo.fn_is_branch_bookable_date(CAST(dbo.now_wib() AS DATE), dbo.fn_default_cabang_id()) AS buka'
    );
  } catch (err) {
    const message = errorText(err);
    if (message.includes('hari_operasional') || message.includes('fn_is_branch_bookable_date')) {
      console.warn(
        'Skema jadwal per cabang belum diterapkan; backend tetap berjalan. Jalankan branch-operating-days-migration.sql di database studio_cukur.',
        message
      );
      return;
    }
    throw err;
  }
}

export function isUniqueError(err: any): boolean {
  const num = err?.number ?? err?.originalError?.info?.number;
  const msg = String(err?.message ?? '');
  return num === 2627 || num === 2601 || msg.includes('sudah terdaftar') || msg.includes('UNIQUE');
}

export function isFkError(err: any): boolean {
  const num = err?.number ?? err?.originalError?.info?.number;
  return num === 547;
}

export function errorText(err: any): string {
  return String(err?.originalError?.info?.message ?? err?.message ?? '');
}

export default pool;
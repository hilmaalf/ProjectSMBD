import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/db';
import { SESSION_COOKIE } from '../config/cookie';

export type Role = 'User' | 'Admin' | 'SuperAdmin';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  isOwner: boolean;
}

type TokenPayload = Partial<AuthUser> & { iat?: number };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Akun harus masih aktif dan token terbit setelah password terakhir diganti.
// password_changed_at disimpan dalam WIB (UTC+7), sedangkan JWT iat adalah detik epoch UTC.
const ACTIVE_SQL: Record<Role, string> = {
  SuperAdmin: `SELECT CAST(0 AS BIT) AS is_owner
               FROM dbo.super_admin
               WHERE super_admin_id = $1 AND is_active = 1
                 AND (password_changed_at IS NULL
                      OR DATEADD(HOUR, -7, password_changed_at) <= DATEADD(SECOND, $2 + 1, CAST('1970-01-01' AS DATETIME2(0))))`,
  Admin: `SELECT COALESCE(is_owner, CAST(0 AS BIT)) AS is_owner
          FROM dbo.admin
          WHERE admin_id = $1 AND is_active = 1
            AND (password_changed_at IS NULL
                 OR DATEADD(HOUR, -7, password_changed_at) <= DATEADD(SECOND, $2 + 1, CAST('1970-01-01' AS DATETIME2(0))))`,
  User: `SELECT CAST(0 AS BIT) AS is_owner
         FROM dbo.users
         WHERE user_id = $1 AND is_active = 1
           AND (password_changed_at IS NULL
                OR DATEADD(HOUR, -7, password_changed_at) <= DATEADD(SECOND, $2 + 1, CAST('1970-01-01' AS DATETIME2(0))))`,
};

export default async function auth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token: string | null = req.cookies?.[SESSION_COOKIE] ?? null;

  if (!token) {
    res.status(401).json({ message: 'Silakan login terlebih dahulu' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ message: 'Konfigurasi server belum lengkap' });
    return;
  }

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as TokenPayload;
  } catch {
    res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
    return;
  }

  const sqlQuery = payload.role ? ACTIVE_SQL[payload.role] : undefined;
  if (!payload.id || !payload.email || !payload.role || !payload.iat || !sqlQuery) {
    res.status(401).json({ message: 'Token tidak valid' });
    return;
  }

  let isOwner = false;
  try {
    const r = await pool.query(sqlQuery, [payload.id, payload.iat]);
    if (r.rows.length === 0) {
      res.status(401).json({ message: 'Akun tidak ditemukan, nonaktif, atau sesi sudah berakhir. Silakan login ulang' });
      return;
    }
    isOwner = Boolean(r.rows[0]?.is_owner);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
    return;
  }

  req.user = { id: payload.id, email: payload.email, role: payload.role, isOwner };
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Akses ditolak' });
      return;
    }
    next();
  };
}

export function requireOwner() {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== 'Admin' || !req.user.isOwner) {
      res.status(403).json({ message: 'Akses khusus Owner' });
      return;
    }
    next();
  };
}

export function requireAdminManager() {
  return (req: Request, res: Response, next: NextFunction): void => {
    const isSuperAdmin = req.user?.role === 'SuperAdmin';
    const isOwner = req.user?.role === 'Admin' && req.user?.isOwner;
    if (!isSuperAdmin && !isOwner) {
      res.status(403).json({ message: 'Akses ditolak' });
      return;
    }
    next();
  };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token: string | null = req.cookies?.[SESSION_COOKIE] ?? bearerToken;
  const secret = process.env.JWT_SECRET;

  if (token && secret) {
    try {
      const p = jwt.verify(token, secret, { algorithms: ['HS256'] }) as TokenPayload;
      const sqlQuery = p.role ? ACTIVE_SQL[p.role] : undefined;
      if (p.id && p.email && p.role && p.iat && sqlQuery) {
        const r = await pool.query(sqlQuery, [p.id, p.iat]);
        if (r.rows.length > 0) {
          req.user = { id: p.id, email: p.email, role: p.role, isOwner: Boolean(r.rows[0]?.is_owner) };
        }
      }
    } catch {
      // token tidak valid atau database bermasalah: lanjut sebagai pengunjung
    }
  }
  next();
}
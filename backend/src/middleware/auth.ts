import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/db';

export type Role = 'User' | 'Admin' | 'SuperAdmin';

export interface AuthUser {
  id: string; // UUID
  email: string;
  role: Role;
}

// Menambahkan properti `user` ke tipe Request milik Express
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Akun harus masih ada dan aktif (dicek di setiap request)
const ACTIVE_SQL: Record<Role, string> = {
  SuperAdmin: 'SELECT 1 FROM super_admin WHERE super_admin_id = $1 AND is_active',
  Admin: 'SELECT 1 FROM admin WHERE admin_id = $1 AND is_active',
  User: 'SELECT 1 FROM users WHERE user_id = $1 AND is_active',
};

export default async function auth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    res.status(401).json({ message: 'Silakan login terlebih dahulu' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ message: 'Konfigurasi server belum lengkap' });
    return;
  }

  let payload: Partial<AuthUser>;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as Partial<AuthUser>;
  } catch {
    res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
    return;
  }

  const sql = payload.role ? ACTIVE_SQL[payload.role] : undefined;
  if (!payload.id || !payload.email || !payload.role || !sql) {
    res.status(401).json({ message: 'Token tidak valid' });
    return;
  }

  try {
    const r = await pool.query(sql, [payload.id]);
    if (r.rows.length === 0) {
      res.status(401).json({ message: 'Akun tidak ditemukan atau sudah nonaktif' });
      return;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
    return;
  }

  req.user = { id: payload.id, email: payload.email, role: payload.role };
  next();
}

// Dipasang SETELAH auth. Contoh: router.post('/', auth, requireRole('User'), handler)
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Akses ditolak' });
      return;
    }
    next();
  };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const secret = process.env.JWT_SECRET;

  if (token && secret) {
    try {
      const p = jwt.verify(token, secret, { algorithms: ['HS256'] }) as Partial<AuthUser>;
      const sql = p.role ? ACTIVE_SQL[p.role] : undefined;
      if (p.id && p.email && p.role && sql) {
        const r = await pool.query(sql, [p.id]);
        if (r.rows.length > 0) req.user = { id: p.id, email: p.email, role: p.role };
      }
    } catch {
      // token tidak valid atau database bermasalah: lanjut sebagai pengunjung
    }
  }
  next();
}
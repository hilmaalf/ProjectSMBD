import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import queueRoutes from './routes/queueRoutes';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import adminRoutes from './routes/adminRoutes';
import treatmentRoutes from './routes/treatmentRoutes';
import productRoutes from './routes/productRoutes';

const isProd = process.env.NODE_ENV === 'production';

// Server menolak jalan kalau kunci JWT kosong atau lemah
if ((process.env.JWT_SECRET ?? '').length < 32) {
  console.error(
    'JWT_SECRET kosong atau kurang dari 32 karakter. Buat dengan: ' +
      `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
  );
  process.exit(1);
}

const app = express();

// Di belakang Cloudflare Tunnel hanya ada 1 proxy. Tanpa ini req.ip berisi IP tunnel, bukan IP pengunjung,
// sehingga pembatas request, IP di audit log, dan verifikasi Turnstile menjadi salah.
app.set('trust proxy', 1);

// Header keamanan standar dan menyembunyikan X-Powered-By.
// CSP dimatikan saat development supaya Swagger UI lokal tidak rusak.
app.use(helmet({ contentSecurityPolicy: isProd ? undefined : false }));

// Hanya frontend-mu yang boleh memanggil API dari browser (pisahkan dengan koma kalau lebih dari satu)
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);

app.use(express.json({ limit: '10kb' }));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/queues', queueRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/admins', adminRoutes);
app.use('/api/v1/treatments', treatmentRoutes);
app.use('/api/v1/products', productRoutes);

// Dokumentasi API tidak ditampilkan di produksi (set ENABLE_DOCS=true kalau memang diperlukan)
if (!isProd || process.env.ENABLE_DOCS === 'true') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// Alamat yang tidak dikenal
app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan' });
});

// Penanganan error terakhir: jangan pernah mengirim detail internal atau stack trace ke klien
app.use((err: any, _req: Request, res: Response, _next: NextFunction): void => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Format JSON tidak valid' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ message: 'Data yang dikirim terlalu besar' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`Server jalan di port ${PORT} (${isProd ? 'production' : 'development'})`));
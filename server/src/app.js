import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { buatPenggunaRepo } from './db/penggunaRepo.js';
import { buatBarangRepo } from './db/barangRepo.js';
import { buatTransaksiRepo } from './db/transaksiRepo.js';
import { buatBarangMasukRepo } from './db/barangMasukRepo.js';
import { buatLaporanRepo } from './db/laporanRepo.js';
import { buatAuthMiddleware } from './middleware/auth.js';
import { buatAsalPermintaanMiddleware } from './middleware/asalPermintaan.js';
import { errorHandler } from './middleware/errorHandler.js';
import { buatTransaksiService } from './services/transaksiService.js';
import { buatBarangMasukService } from './services/barangMasukService.js';
import { buatLaporanService } from './services/laporanService.js';
import { buatBarcodeLookupService } from './services/barcodeLookupService.js';
import { buatPenggunaService } from './services/penggunaService.js';
import { buatAuthRouter } from './routes/auth.js';
import { buatBarangRouter } from './routes/barang.js';
import { buatTransaksiRouter } from './routes/transaksi.js';
import { buatBarangMasukRouter } from './routes/barangMasuk.js';
import { buatLaporanRouter } from './routes/laporan.js';
import { buatPenggunaRouter } from './routes/pengguna.js';

/**
 * Merakit aplikasi Express beserta middleware keamanan, repository, service, dan rute API.
 * Dipisahkan dari index.js agar mudah diuji oleh test suite otomatis.
 */
export function buatApp({
  db,
  konfigurasi = config,
  batasLogin,
  barcodeLookupService: customLookupService,
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: konfigurasi.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use(buatAsalPermintaanMiddleware(konfigurasi.CORS_ORIGIN));

  // Inisialisasi lapisan database dan layanan bisnis
  const penggunaRepo = buatPenggunaRepo(db);
  const barangRepo = buatBarangRepo(db);
  const transaksiRepo = buatTransaksiRepo(db);
  const barangMasukRepo = buatBarangMasukRepo(db);
  const laporanRepo = buatLaporanRepo(db);

  const authMiddleware = buatAuthMiddleware({
    penggunaRepo,
    jwtSecret: konfigurasi.JWT_SECRET,
    cookieName: konfigurasi.COOKIE_NAME,
  });

  const transaksiService = buatTransaksiService({ barangRepo, transaksiRepo });
  const barangMasukService = buatBarangMasukService({
    barangRepo,
    barangMasukRepo,
  });
  const laporanService = buatLaporanService({ laporanRepo });
  const penggunaService = buatPenggunaService({ penggunaRepo });
  const barcodeLookupService =
    customLookupService ||
    buatBarcodeLookupService({
      timeoutMs: konfigurasi.BARCODE_LOOKUP_TIMEOUT_MS,
      userAgent: konfigurasi.BARCODE_LOOKUP_USER_AGENT,
    });

  // Endpoint pemeriksaan kesehatan server (tanpa login)
  app.get('/api/kesehatan', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(
    '/api/auth',
    buatAuthRouter({ penggunaRepo, authMiddleware, konfigurasi, batasLogin })
  );
  app.use(
    '/api/barang',
    buatBarangRouter({ barangRepo, authMiddleware, barcodeLookupService })
  );
  app.use(
    '/api/transaksi',
    buatTransaksiRouter({ transaksiService, authMiddleware })
  );
  app.use(
    '/api/barang-masuk',
    buatBarangMasukRouter({ barangMasukService, authMiddleware })
  );
  app.use(
    '/api/laporan',
    buatLaporanRouter({ laporanService, authMiddleware })
  );
  app.use(
    '/api/pengguna',
    buatPenggunaRouter({ penggunaService, authMiddleware })
  );

  // Rute /api yang tidak dikenal mengembalikan 404 JSON
  app.use('/api', (req, res) => {
    res.status(404).json({ pesan: 'Endpoint tidak ditemukan.' });
  });

  app.use(errorHandler);

  return app;
}

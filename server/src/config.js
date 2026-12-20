import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = Number(process.env.PORT) || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function selesaikanDbPath(rawPath) {
  const nilai = rawPath || './data/kasirku.db';
  if (nilai === ':memory:') {
    return ':memory:';
  }
  return path.isAbsolute(nilai) ? nilai : path.resolve(SERVER_ROOT, nilai);
}

function siapkanJwtSecret() {
  const dariEnv = (process.env.JWT_SECRET || '').trim();
  if (dariEnv) {
    return dariEnv;
  }
  if (NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET wajib diisi saat NODE_ENV=production. Server dibatalkan.'
    );
  }
  const secretSementara = crypto.randomBytes(32).toString('hex');
  if (NODE_ENV !== 'test') {
    console.warn(
      '[PERINGATAN] JWT_SECRET kosong. Menggunakan secret acak sementara (sesi login akan hilang saat server restart).'
    );
  }
  return secretSementara;
}

export const config = {
  NODE_ENV,
  PORT,
  DB_PATH: selesaikanDbPath(process.env.DB_PATH),
  JWT_SECRET: siapkanJwtSecret(),
  CORS_ORIGIN,
  COOKIE_NAME: 'kasirku_sesi',
  JWT_EXPIRES_IN: '8h',
  COOKIE_MAX_AGE_MS: 8 * 60 * 60 * 1000,
  BARCODE_LOOKUP_TIMEOUT_MS: Number(process.env.BARCODE_LOOKUP_TIMEOUT_MS) || 5000,
  BARCODE_LOOKUP_USER_AGENT:
    process.env.BARCODE_LOOKUP_USER_AGENT || 'KasirKu/1.0 (https://kasirku.local)',
  SERVER_ROOT,
};

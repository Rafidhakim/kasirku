import { bukaDatabase } from '../src/db/koneksi.js';
import { jalankanSeed } from '../src/scripts/seed.js';
import { buatApp } from '../src/app.js';

/**
 * Menyalakan server uji dengan database SQLite `:memory:` yang sudah diisi seed.
 */
export async function mulaiServerUji({ batasLogin, barcodeLookupService } = {}) {
  const db = bukaDatabase(':memory:');
  jalankanSeed(db, { senyap: true });

  const konfigurasi = {
    NODE_ENV: 'test',
    PORT: 0,
    DB_PATH: ':memory:',
    JWT_SECRET: 'secret-uji-kasirku-32-karakter-aman',
    CORS_ORIGIN: 'http://localhost:5173',
    COOKIE_NAME: 'kasirku_sesi',
    JWT_EXPIRES_IN: '8h',
    COOKIE_MAX_AGE_MS: 8 * 60 * 60 * 1000,
    BARCODE_LOOKUP_TIMEOUT_MS: 2000,
    BARCODE_LOOKUP_USER_AGENT: 'KasirKu-Test/1.0',
  };

  const app = buatApp({ db, konfigurasi, batasLogin, barcodeLookupService });

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, () => resolve(srv));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function kirim(jalur, { method = 'GET', body, cookie, headers = {} } = {}) {
    const semuaHeader = { ...headers };
    if (body !== undefined) {
      semuaHeader['Content-Type'] = 'application/json';
    }
    if (cookie) {
      semuaHeader.Cookie = cookie;
    }

    const res = await fetch(`${baseUrl}${jalur}`, {
      method,
      headers: semuaHeader,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const setCookie = res.headers.get('set-cookie') || '';
    const teks = await res.text();
    let json = null;
    try {
      json = teks ? JSON.parse(teks) : null;
    } catch {
      json = null;
    }

    return { status: res.status, json, teks, setCookie, headers: res.headers };
  }

  async function loginSebagai(username, password) {
    const res = await kirim('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    const cookiePair = res.setCookie.split(';')[0] || '';
    return { ...res, cookie: cookiePair };
  }

  async function tutup() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { db, baseUrl, kirim, loginSebagai, tutup };
}

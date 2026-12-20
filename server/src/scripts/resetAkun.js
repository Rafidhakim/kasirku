import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { bukaDatabase } from '../db/koneksi.js';
import { inisialisasiSkema } from '../db/skema.js';
import { buatPenggunaRepo } from '../db/penggunaRepo.js';

/**
 * Menginisialisasi ulang seluruh akun pengguna menjadi dua akun resmi:
 * 1. admin (Admin Toko, peran: admin)
 * 2. rafid.hakim (DTM Rafid Hakim, peran: kasir)
 * Aman dijalankan berulang (tidak menduplikasi akun dan mempertahankan seluruh transaksi & barang masuk).
 */
export function jalankanResetAkun(db, { senyap = false } = {}) {
  inisialisasiSkema(db);
  const penggunaRepo = buatPenggunaRepo(db);

  const passAdmin = process.env.SEED_ADMIN_PASSWORD || 'Admin#12345';
  const passKasir = process.env.SEED_KASIR_PASSWORD || 'password';

  const hasil = penggunaRepo.resetAkunAwalAtomik({
    adminBaru: {
      username: 'admin',
      nama: 'Admin Toko',
      passwordHash: bcrypt.hashSync(passAdmin, 10),
    },
    kasirBaru: {
      username: 'rafid.hakim',
      nama: 'DTM Rafid Hakim',
      passwordHash: bcrypt.hashSync(passKasir, 10),
    },
  });

  if (!senyap) {
    console.log(
      `Reset akun selesai: ${hasil.jumlahAkunLamaDihapus} akun lama diganti dengan 2 akun resmi (admin & rafid.hakim).`
    );
  }

  return hasil;
}

const adalahEksekusiLangsung =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);

if (adalahEksekusiLangsung) {
  const db = bukaDatabase(config.DB_PATH);
  try {
    jalankanResetAkun(db);
  } finally {
    db.close();
  }
}

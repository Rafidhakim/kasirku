import fs from 'node:fs';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { bukaDatabase } from '../db/koneksi.js';
import { inisialisasiSkema } from '../db/skema.js';
import { buatBarangRepo } from '../db/barangRepo.js';
import { buatPenggunaRepo } from '../db/penggunaRepo.js';

const BARANG_SEED = [
  { kode: 'B001', nama: 'Beras 1 kg', hargaJual: 14000, hargaBeli: 12000, stok: 50 },
  { kode: 'B002', nama: 'Minyak Goreng 1 L', hargaJual: 18000, hargaBeli: 16000, stok: 40 },
  { kode: 'B003', nama: 'Gula Pasir 1 kg', hargaJual: 16000, hargaBeli: 14000, stok: 40 },
  { kode: 'B004', nama: 'Telur 1 kg', hargaJual: 28000, hargaBeli: 25000, stok: 30 },
  { kode: 'B005', nama: 'Mie Instan', hargaJual: 3500, hargaBeli: 3000, stok: 100 },
  { kode: 'B006', nama: 'Kopi Sachet', hargaJual: 2000, hargaBeli: 1700, stok: 100 },
  { kode: 'B007', nama: 'Teh Celup (box)', hargaJual: 7500, hargaBeli: 6500, stok: 40 },
  { kode: 'B008', nama: 'Air Mineral 600 ml', hargaJual: 3000, hargaBeli: 2400, stok: 80 },
  { kode: 'B009', nama: 'Sabun Mandi', hargaJual: 4500, hargaBeli: 3600, stok: 60 },
  { kode: 'B010', nama: 'Susu Kental Manis', hargaJual: 12000, hargaBeli: 10500, stok: 35 },
];

/**
 * Mengisi skema, 10 barang awal, dan 2 akun awal secara idempotent.
 * Dipakai oleh CLI `npm run seed` maupun test otomatis.
 */
export function jalankanSeed(db, { senyap = false } = {}) {
  inisialisasiSkema(db);

  const barangRepo = buatBarangRepo(db);
  const penggunaRepo = buatPenggunaRepo(db);

  let barangDitambah = 0;
  if (barangRepo.hitungSemua() === 0) {
    for (let i = 0; i < BARANG_SEED.length; i += 1) {
      barangRepo.tambah(BARANG_SEED[i]);
      barangDitambah += 1;
    }
  }

  let penggunaDitambah = 0;
  if (penggunaRepo.hitungSemua() === 0) {
    const passAdmin = process.env.SEED_ADMIN_PASSWORD || 'Admin#12345';
    const passKasir = process.env.SEED_KASIR_PASSWORD || 'password';

    penggunaRepo.tambah({
      username: 'admin',
      nama: 'Admin Toko',
      peran: 'admin',
      passwordHash: bcrypt.hashSync(passAdmin, 10),
    });
    penggunaRepo.tambah({
      username: 'rafid.hakim',
      nama: 'DTM Rafid Hakim',
      peran: 'kasir',
      passwordHash: bcrypt.hashSync(passKasir, 10),
    });
    penggunaDitambah = 2;
  }

  if (!senyap) {
    console.log(
      `Seed selesai: ${barangDitambah} barang ditambahkan, ${penggunaDitambah} akun ditambahkan.`
    );
    if (penggunaDitambah > 0) {
      console.log(
        'Akun awal: admin (Admin Toko) dan rafid.hakim (DTM Rafid Hakim). Segera ganti password awal setelah login!'
      );
    }
  }

  return { barangDitambah, penggunaDitambah };
}

async function jalankanDariCli() {
  const modeFresh = process.argv.includes('--fresh');

  if (modeFresh) {
    if (config.NODE_ENV === 'production') {
      console.error('Opsi --fresh dilarang dijalankan saat NODE_ENV=production.');
      process.exit(1);
    }

    const rl = readline.createInterface({ input, output });
    const jawaban = await rl.question(
      'PERINGATAN: Ini akan menghapus seluruh database dan mengisi ulang data awal. Ketik "YA" untuk melanjutkan: '
    );
    rl.close();

    if (jawaban.trim() !== 'YA') {
      console.log('Seed --fresh dibatalkan.');
      return;
    }

    const berkasDb = [
      config.DB_PATH,
      `${config.DB_PATH}-wal`,
      `${config.DB_PATH}-shm`,
    ];
    for (let i = 0; i < berkasDb.length; i += 1) {
      if (fs.existsSync(berkasDb[i])) {
        fs.rmSync(berkasDb[i], { force: true });
      }
    }
  }

  const db = bukaDatabase(config.DB_PATH);
  try {
    jalankanSeed(db);
  } finally {
    db.close();
  }
}

const adalahEksekusiLangsung =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);

if (adalahEksekusiLangsung) {
  jalankanDariCli().catch((err) => {
    console.error('Gagal menjalankan seed:', err.message);
    process.exit(1);
  });
}

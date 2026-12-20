import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';
import { bukaDatabase } from '../src/db/koneksi.js';
import { inisialisasiSkema } from '../src/db/skema.js';

describe('Integrasi Barcode Produk dan Migrasi Aman', () => {
  let ctx;
  let cookieAdmin;
  let cookieKasir;

  beforeEach(async () => {
    ctx = await mulaiServerUji();
    cookieAdmin = (await ctx.loginSebagai('admin', 'Admin#12345')).cookie;
    cookieKasir = (await ctx.loginSebagai('rafid.hakim', 'password')).cookie;
  });

  afterEach(async () => {
    await ctx.tutup();
  });

  it('migrasi aman menambahkan kolom barcode ke database lama tanpa menghapus data lama', () => {
    const dbLama = bukaDatabase(':memory:');
    try {
      // Simulasikan skema tabel barang sebelum Tahap 10 (tanpa kolom barcode)
      dbLama.exec(`
        CREATE TABLE barang (
          kode TEXT PRIMARY KEY,
          nama TEXT NOT NULL,
          harga_beli INTEGER NOT NULL,
          harga_jual INTEGER NOT NULL,
          stok INTEGER NOT NULL,
          aktif INTEGER NOT NULL DEFAULT 1
        );
        INSERT INTO barang (kode, nama, harga_beli, harga_jual, stok, aktif)
        VALUES ('B001', 'Beras 1 kg', 12000, 14000, 50, 1);
      `);

      inisialisasiSkema(dbLama);

      const kolom = dbLama.pragma('table_info(barang)').map((c) => c.name);
      assert.ok(kolom.includes('barcode'));

      const baris = dbLama
        .prepare('SELECT kode, nama, barcode, stok FROM barang WHERE kode = ?')
        .get('B001');
      assert.deepEqual(baris, {
        kode: 'B001',
        nama: 'Beras 1 kg',
        barcode: null,
        stok: 50,
      });
    } finally {
      dbLama.close();
    }
  });

  it('menambah produk dengan barcode (termasuk nol di depan & spasi), mengubah, menolak duplikat, dan menangani barcode kosong', async () => {
    // 1. Tambah produk dengan barcode berawalan nol & spasi di pinggir
    const tambah1 = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Roti Tawar',
        barcode: '  0089912345001  ',
        harga: 15000,
        hargaBeli: 12000,
        stok: 20,
      },
    });
    assert.equal(tambah1.status, 201);
    assert.equal(tambah1.json.barcode, '0089912345001');

    // 2. Tolak barcode duplikat pada produk baru
    const duplikat = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Roti Cokelat',
        barcode: '0089912345001',
        harga: 16000,
        hargaBeli: 13000,
        stok: 10,
      },
    });
    assert.equal(duplikat.status, 409);
    assert.equal(duplikat.json.pesan, 'Barcode sudah digunakan produk lain.');

    // 3. Dua produk berbeda dengan barcode kosong ("   " dan "") tidak konflik (disimpan sebagai NULL)
    const kosong1 = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Produk Tanpa Barcode A',
        barcode: '   ',
        harga: 5000,
        hargaBeli: 4000,
        stok: 10,
      },
    });
    assert.equal(kosong1.status, 201);
    assert.equal(kosong1.json.barcode, null);

    const kosong2 = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Produk Tanpa Barcode B',
        barcode: '',
        harga: 6000,
        hargaBeli: 4500,
        stok: 10,
      },
    });
    assert.equal(kosong2.status, 201);
    assert.equal(kosong2.json.barcode, null);

    // 4. Ubah barcode produk B001 dan pastikan konflik duplikat saat ubah ditolak
    const ubahOk = await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: 'Beras 1 kg',
        barcode: '8991002003001',
        harga: 14000,
        hargaBeli: 12000,
        stok: 50,
      },
    });
    assert.equal(ubahOk.status, 200);
    assert.equal(ubahOk.json.barcode, '8991002003001');

    const ubahDuplikat = await ctx.kirim('/api/barang/B002', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: 'Minyak Goreng 1 L',
        barcode: '8991002003001',
        harga: 18000,
        hargaBeli: 16000,
        stok: 40,
      },
    });
    assert.equal(ubahDuplikat.status, 409);
    assert.equal(ubahDuplikat.json.pesan, 'Barcode sudah digunakan produk lain.');
  });

  it('pencarian GET /api/barang/barcode/:barcode menghormati peran (tanpa hargaBeli untuk kasir) dan 404 bila tidak ditemukan', async () => {
    await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: 'Beras 1 kg',
        barcode: '0089900011122',
        harga: 14000,
        hargaBeli: 12000,
        stok: 50,
      },
    });

    // Tanpa login -> 401
    const anon = await ctx.kirim('/api/barang/barcode/0089900011122');
    assert.equal(anon.status, 401);

    // Kasir -> 200 tanpa hargaBeli
    const cariKasir = await ctx.kirim('/api/barang/barcode/0089900011122', {
      cookie: cookieKasir,
    });
    assert.equal(cariKasir.status, 200);
    assert.equal(cariKasir.json.kode, 'B001');
    assert.equal(cariKasir.json.barcode, '0089900011122');
    assert.equal('hargaBeli' in cariKasir.json, false);

    // Admin -> 200 dengan hargaBeli
    const cariAdmin = await ctx.kirim('/api/barang/barcode/0089900011122', {
      cookie: cookieAdmin,
    });
    assert.equal(cariAdmin.status, 200);
    assert.equal(cariAdmin.json.hargaBeli, 12000);

    // Tidak ditemukan -> 404
    const tidakAda = await ctx.kirim('/api/barang/barcode/9999999999999', {
      cookie: cookieKasir,
    });
    assert.equal(tidakAda.status, 404);
    assert.equal(tidakAda.json.pesan, 'Barcode belum terdaftar.');

    // Kasir tetap ditolak (403) saat mencoba mendaftarkan/mengubah barcode
    const kasirUbah = await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieKasir,
      body: {
        nama: 'Beras 1 kg',
        barcode: '111',
        harga: 14000,
        hargaBeli: 12000,
        stok: 50,
      },
    });
    assert.equal(kasirUbah.status, 403);
  });

  it('menambah/mengubah barcode tidak mengubah data transaksi lama maupun riwayat barang masuk lama', async () => {
    const trx = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: { items: [{ kode: 'B001', jumlah: 2 }], uangDibayar: 30000 },
    });
    assert.equal(trx.status, 201);

    const bm = await ctx.kirim('/api/barang-masuk', {
      method: 'POST',
      cookie: cookieAdmin,
      body: { kode: 'B001', jumlah: 10, hargaBeli: 12500, catatan: 'Awal' },
    });
    assert.equal(bm.status, 201);

    // Ubah barcode B001
    await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: 'Beras 1 kg',
        barcode: '8990011223344',
        harga: 14000,
        hargaBeli: 12500,
        stok: 58,
      },
    });

    const cekTrx = await ctx.kirim('/api/transaksi/TRX-0001', {
      cookie: cookieAdmin,
    });
    assert.equal(cekTrx.status, 200);
    assert.equal(cekTrx.json.items[0].hargaBeli, 12000);
    assert.equal(cekTrx.json.totalBayar, 28000);

    const cekBm = await ctx.kirim('/api/barang-masuk', { cookie: cookieAdmin });
    assert.equal(cekBm.status, 200);
    assert.equal(cekBm.json.length, 1);
    assert.equal(cekBm.json[0].hargaBeli, 12500);
  });
});

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';

describe('Endpoint Barang, Otorisasi Peran, dan Validasi', () => {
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

  it('GET /api/barang oleh kasir tidak mengandung hargaBeli, oleh admin mengandung hargaBeli', async () => {
    const resKasir = await ctx.kirim('/api/barang', { cookie: cookieKasir });
    assert.equal(resKasir.status, 200);
    assert.equal(resKasir.json.length, 10);
    for (const item of resKasir.json) {
      assert.equal('hargaBeli' in item, false);
      assert.equal('harga_beli' in item, false);
    }

    const resAdmin = await ctx.kirim('/api/barang', { cookie: cookieAdmin });
    assert.equal(resAdmin.status, 200);
    assert.equal(resAdmin.json.length, 10);
    for (const item of resAdmin.json) {
      assert.equal(typeof item.hargaBeli, 'number');
    }
  });

  it('kasir ditolak (403) pada POST/PUT/DELETE /api/barang, sedangkan admin berhasil', async () => {
    const postKasir = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieKasir,
      body: { nama: 'Roti Tawar', harga: 15000, hargaBeli: 12000, stok: 20 },
    });
    assert.equal(postKasir.status, 403);

    const putKasir = await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieKasir,
      body: { nama: 'Beras 1 kg', harga: 15000, hargaBeli: 12000, stok: 50 },
    });
    assert.equal(putKasir.status, 403);

    const delKasir = await ctx.kirim('/api/barang/B001', {
      method: 'DELETE',
      cookie: cookieKasir,
    });
    assert.equal(delKasir.status, 403);

    // Admin menambah, mengubah, dan soft delete barang
    const tambah = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: { nama: 'Roti Tawar', harga: 15000, hargaBeli: 12000, stok: 20 },
    });
    assert.equal(tambah.status, 201);
    assert.equal(tambah.json.kode, 'B011');

    const ubah = await ctx.kirim('/api/barang/B011', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: { nama: 'Roti Gandum', harga: 17000, hargaBeli: 13000, stok: 15 },
    });
    assert.equal(ubah.status, 200);
    assert.equal(ubah.json.nama, 'Roti Gandum');

    const hapus = await ctx.kirim('/api/barang/B011', {
      method: 'DELETE',
      cookie: cookieAdmin,
    });
    assert.equal(hapus.status, 200);

    // Tambah barang baru setelah soft delete tetap mendapat B012 (kode tidak dipakai ulang)
    const tambahLagi = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: cookieAdmin,
      body: { nama: 'Roti Gandum', harga: 18000, hargaBeli: 14000, stok: 10 },
    });
    assert.equal(tambahLagi.status, 201);
    assert.equal(tambahLagi.json.kode, 'B012');
  });

  it('validasi barang mengembalikan pesan error persis untuk setiap kasus', async () => {
    const kasus = [
      {
        body: { nama: '   ', harga: 10000, hargaBeli: 8000, stok: 10 },
        status: 400,
        pesan: 'Nama barang wajib diisi.',
      },
      {
        body: { nama: 'A'.repeat(41), harga: 10000, hargaBeli: 8000, stok: 10 },
        status: 400,
        pesan: 'Nama barang maksimal 40 karakter.',
      },
      {
        body: { nama: 'beras 1 kg', harga: 14000, hargaBeli: 12000, stok: 10 },
        status: 409,
        pesan: 'Nama barang sudah ada.',
      },
      {
        body: { nama: 'Produk Uji', harga: 0, hargaBeli: 8000, stok: 10 },
        status: 400,
        pesan: 'Harga harus angka bulat minimal 1.',
      },
      {
        body: { nama: 'Produk Uji', harga: 1500.5, hargaBeli: 8000, stok: 10 },
        status: 400,
        pesan: 'Harga harus angka bulat minimal 1.',
      },
      {
        body: { nama: 'Produk Uji', harga: 10000, hargaBeli: -1, stok: 10 },
        status: 400,
        pesan: 'Harga beli harus angka bulat minimal 0.',
      },
      {
        body: { nama: 'Produk Uji', harga: 10000, hargaBeli: 8000, stok: -5 },
        status: 400,
        pesan: 'Stok harus angka bulat minimal 0.',
      },
    ];

    for (const uji of kasus) {
      const res = await ctx.kirim('/api/barang', {
        method: 'POST',
        cookie: cookieAdmin,
        body: uji.body,
      });
      assert.equal(res.status, uji.status);
      assert.equal(res.json.pesan, uji.pesan);
    }
  });
});

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';

describe('Endpoint Barang Masuk (Khusus Admin)', () => {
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

  it('kasir ditolak (403) pada POST dan GET /api/barang-masuk', async () => {
    const postKasir = await ctx.kirim('/api/barang-masuk', {
      method: 'POST',
      cookie: cookieKasir,
      body: { kode: 'B001', jumlah: 10, hargaBeli: 12500 },
    });
    assert.equal(postKasir.status, 403);

    const getKasir = await ctx.kirim('/api/barang-masuk', {
      cookie: cookieKasir,
    });
    assert.equal(getKasir.status, 403);
  });

  it('admin mencatat barang masuk -> stok bertambah, harga_beli diperbarui, riwayat tersimpan', async () => {
    const catat = await ctx.kirim('/api/barang-masuk', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        kode: 'B001',
        jumlah: 20,
        hargaBeli: 12500,
        catatan: 'Restok mingguan',
      },
    });
    assert.equal(catat.status, 201);
    assert.equal(catat.json.kode, 'B001');
    assert.equal(catat.json.jumlah, 20);
    assert.equal(catat.json.hargaBeli, 12500);
    assert.equal(catat.json.stokTerbaru, 70);

    const barang = await ctx.kirim('/api/barang', { cookie: cookieAdmin });
    const beras = barang.json.find((b) => b.kode === 'B001');
    assert.equal(beras.stok, 70);
    assert.equal(beras.hargaBeli, 12500);

    const riwayat = await ctx.kirim('/api/barang-masuk', {
      cookie: cookieAdmin,
    });
    assert.equal(riwayat.status, 200);
    assert.equal(riwayat.json.length, 1);
    assert.equal(riwayat.json[0].catatan, 'Restok mingguan');
  });

  it('validasi barang masuk menolak input tidak valid dengan pesan tepat', async () => {
    const kasus = [
      {
        body: { kode: 'B001', jumlah: 0, hargaBeli: 12000 },
        status: 400,
        pesan: 'Jumlah harus angka bulat minimal 1.',
      },
      {
        body: { kode: 'B001', jumlah: 5, hargaBeli: -100 },
        status: 400,
        pesan: 'Harga beli harus angka bulat minimal 0.',
      },
      {
        body: { kode: 'B001', jumlah: 5, hargaBeli: 12000, tanggal: '2099-01-01' },
        status: 400,
        pesan: 'Tanggal tidak valid.',
      },
      {
        body: { kode: 'B001', jumlah: 5, hargaBeli: 12000, tanggal: '2026-02-30' },
        status: 400,
        pesan: 'Tanggal tidak valid.',
      },
      {
        body: { kode: 'B999', jumlah: 5, hargaBeli: 12000 },
        status: 404,
        pesan: 'Barang B999 tidak ditemukan.',
      },
    ];

    for (const uji of kasus) {
      const res = await ctx.kirim('/api/barang-masuk', {
        method: 'POST',
        cookie: cookieAdmin,
        body: uji.body,
      });
      assert.equal(res.status, uji.status);
      assert.equal(res.json.pesan, uji.pesan);
    }
  });
});

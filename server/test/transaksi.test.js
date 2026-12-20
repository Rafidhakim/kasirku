import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';

describe('Endpoint Transaksi, Diskon, Atomisitas, dan Integritas Riwayat', () => {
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

  it('menghitung transaksi 0%, 3%, 5%, 10% dengan benar dan mengurangi stok', async () => {
    // 2 x B001 (Rp 28.000, 0%)
    const t1 = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: { items: [{ kode: 'B001', jumlah: 2 }], uangDibayar: 30000 },
    });
    assert.equal(t1.status, 201);
    assert.equal(t1.json.nomor, 'TRX-0001');
    assert.equal(t1.json.total, 28000);
    assert.equal(t1.json.persenDiskon, 0);
    assert.equal(t1.json.nilaiDiskon, 0);
    assert.equal(t1.json.totalBayar, 28000);
    assert.equal(t1.json.kembalian, 2000);
    assert.equal('hargaBeli' in t1.json.items[0], false);

    // Stok B001 berkurang dari 50 menjadi 48
    const barang = await ctx.kirim('/api/barang', { cookie: cookieKasir });
    const beras = barang.json.find((b) => b.kode === 'B001');
    assert.equal(beras.stok, 48);

    // 3 x B004 (Rp 84.000, 3% = 2.520, bayar 81.480)
    const t2 = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: { items: [{ kode: 'B004', jumlah: 3 }], uangDibayar: 100000 },
    });
    assert.equal(t2.status, 201);
    assert.equal(t2.json.nomor, 'TRX-0002');
    assert.equal(t2.json.total, 84000);
    assert.equal(t2.json.persenDiskon, 3);
    assert.equal(t2.json.nilaiDiskon, 2520);
    assert.equal(t2.json.totalBayar, 81480);

    // 2 x B002 + 3 x B004, uang 150.000 (Rp 120.000, 5% = 6.000, bayar 114.000, kembalian 36.000)
    const t3 = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: {
        items: [
          { kode: 'B002', jumlah: 2 },
          { kode: 'B004', jumlah: 3 },
        ],
        uangDibayar: 150000,
      },
    });
    assert.equal(t3.status, 201);
    assert.equal(t3.json.nomor, 'TRX-0003');
    assert.equal(t3.json.total, 120000);
    assert.equal(t3.json.persenDiskon, 5);
    assert.equal(t3.json.nilaiDiskon, 6000);
    assert.equal(t3.json.totalBayar, 114000);
    assert.equal(t3.json.kembalian, 36000);

    // 10 x B004 (Rp 280.000, 10% = 28.000, bayar 252.000)
    const t4 = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieAdmin,
      body: { items: [{ kode: 'B004', jumlah: 10 }], uangDibayar: 300000 },
    });
    assert.equal(t4.status, 201);
    assert.equal(t4.json.nomor, 'TRX-0004');
    assert.equal(t4.json.total, 280000);
    assert.equal(t4.json.persenDiskon, 10);
    assert.equal(t4.json.nilaiDiskon, 28000);
    assert.equal(t4.json.totalBayar, 252000);
    assert.equal(t4.json.items[0].hargaBeli, 25000);
  });

  it('semua pesan validasi transaksi muncul dengan kode status dan pesan persis', async () => {
    const kasus = [
      {
        body: { items: [], uangDibayar: 50000 },
        status: 400,
        pesan: 'Keranjang masih kosong.',
      },
      {
        body: { items: [{ kode: 'B001', jumlah: 0 }], uangDibayar: 50000 },
        status: 400,
        pesan: 'Data keranjang tidak valid.',
      },
      {
        body: {
          items: [
            { kode: 'B001', jumlah: 1 },
            { kode: 'B001', jumlah: 2 },
          ],
          uangDibayar: 50000,
        },
        status: 400,
        pesan: 'Data keranjang tidak valid.',
      },
      {
        body: { items: [{ kode: 'B999', jumlah: 1 }], uangDibayar: 50000 },
        status: 404,
        pesan: 'Barang B999 tidak ditemukan.',
      },
      {
        body: { items: [{ kode: 'B001', jumlah: 1 }], uangDibayar: 0 },
        status: 400,
        pesan: 'Masukkan nominal uang yang valid.',
      },
      {
        body: { items: [{ kode: 'B004', jumlah: 99 }], uangDibayar: 5000000 },
        status: 409,
        pesan: 'Stok Telur 1 kg tidak cukup. Tersedia: 30.',
      },
      {
        body: {
          items: [
            { kode: 'B002', jumlah: 2 },
            { kode: 'B004', jumlah: 3 },
          ],
          uangDibayar: 100000,
        },
        status: 400,
        pesan: 'Uang kurang Rp 14.000.',
      },
    ];

    for (const uji of kasus) {
      const res = await ctx.kirim('/api/transaksi', {
        method: 'POST',
        cookie: cookieKasir,
        body: uji.body,
      });
      assert.equal(res.status, uji.status);
      assert.equal(res.json.pesan, uji.pesan);
    }
  });

  it('transaksi atomik: jika item kedua stok kurang (409), stok item pertama tidak berkurang dan transaksi tidak tersimpan', async () => {
    const res = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: {
        items: [
          { kode: 'B001', jumlah: 5 },
          { kode: 'B004', jumlah: 999 },
        ],
        uangDibayar: 99999999,
      },
    });
    assert.equal(res.status, 409);

    const barang = await ctx.kirim('/api/barang', { cookie: cookieKasir });
    const beras = barang.json.find((b) => b.kode === 'B001');
    assert.equal(beras.stok, 50);

    const riwayat = await ctx.kirim('/api/transaksi', { cookie: cookieKasir });
    assert.equal(riwayat.json.length, 0);
  });

  it('server mengabaikan harga palsu dari klien dan menjaga transaksi lama tetap utuh setelah barang diubah/dihapus', async () => {
    // Kirim harga palsu Rp 1 — server wajib memakai harga DB (14000)
    const trx = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: {
        items: [{ kode: 'B001', jumlah: 2, harga: 1, hargaSatuan: 1 }],
        uangDibayar: 30000,
      },
    });
    assert.equal(trx.status, 201);
    assert.equal(trx.json.total, 28000);
    assert.equal(trx.json.items[0].hargaSatuan, 14000);

    // Admin mengubah nama & harga B001 lalu soft delete B001
    await ctx.kirim('/api/barang/B001', {
      method: 'PUT',
      cookie: cookieAdmin,
      body: { nama: 'Beras Premium', harga: 25000, hargaBeli: 20000, stok: 10 },
    });
    await ctx.kirim('/api/barang/B001', {
      method: 'DELETE',
      cookie: cookieAdmin,
    });

    // Barang nonaktif tidak muncul di GET /api/barang dan tidak bisa dijual lagi
    const daftarBarang = await ctx.kirim('/api/barang', { cookie: cookieKasir });
    assert.equal(
      daftarBarang.json.some((b) => b.kode === 'B001'),
      false
    );

    const jualNonaktif = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: { items: [{ kode: 'B001', jumlah: 1 }], uangDibayar: 50000 },
    });
    assert.equal(jualNonaktif.status, 404);

    // Transaksi lama tetap menyimpan salinan nama, harga jual, dan harga beli saat transaksi
    const detailAdmin = await ctx.kirim('/api/transaksi/TRX-0001', {
      cookie: cookieAdmin,
    });
    assert.equal(detailAdmin.status, 200);
    assert.equal(detailAdmin.json.items[0].nama, 'Beras 1 kg');
    assert.equal(detailAdmin.json.items[0].hargaSatuan, 14000);
    assert.equal(detailAdmin.json.items[0].hargaBeli, 12000);

    const tidakAda = await ctx.kirim('/api/transaksi/TRX-9999', {
      cookie: cookieKasir,
    });
    assert.equal(tidakAda.status, 404);
    assert.equal(tidakAda.json.pesan, 'Struk tidak ditemukan.');
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buatBarcodeLookupService } from '../src/services/barcodeLookupService.js';
import { mulaiServerUji } from './helper.js';

function buatResponMock(status, badan) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      if (badan === 'INVALID_JSON') {
        throw new SyntaxError('Unexpected token');
      }
      return badan;
    },
  };
}

describe('Barcode Lookup Eksternal, Normalisasi, Cache, dan Rute', () => {
  it('ditemukan di sumber utama (Open Food Facts), mempertahankan nol di depan, dan normalisasi konsisten', async () => {
    let urlDipanggil = '';
    const service = buatBarcodeLookupService({
      fetchFn: async (url) => {
        urlDipanggil = url;
        return buatResponMock(200, {
          status: 1,
          product: {
            product_name_id: 'Indomie Mi Goreng',
            brands: 'Indomie',
            categories: 'Makanan, Mie Instan, Lainnya',
            generic_name: 'Mi instan goreng rasa original',
            quantity: '85 g',
            manufacturing_places: 'Indonesia',
            image_front_small_url: 'https://images.openfoodfacts.org/indomie.jpg',
          },
        });
      },
    });

    const hasil = await service.cariBarcode('  0089910021010  ');
    assert.match(urlDipanggil, /world\.openfoodfacts\.org\/api\/v2\/product\/0089910021010\.json/);
    assert.equal(hasil.barcode, '0089910021010');
    assert.equal(hasil.ditemukan, true);
    assert.equal(hasil.layananTersedia, true);
    assert.equal(hasil.dariCache, false);
    assert.equal(hasil.sumber, 'Open Food Facts');
    assert.equal(hasil.nama, 'Indomie Mi Goreng');
    assert.equal(hasil.merek, 'Indomie');
    assert.equal(hasil.kategori, 'Makanan, Mie Instan');
    assert.equal(hasil.deskripsi, 'Mi instan goreng rasa original');
    assert.equal(hasil.beratBersih, '85 g');
    assert.equal(hasil.produsen, 'Indonesia');
    assert.equal(hasil.gambar, 'https://images.openfoodfacts.org/indomie.jpg');
    assert.equal('harga' in hasil, false);
    assert.equal('hargaBeli' in hasil, false);
  });

  it('fallback ke sumber kedua (Open Beauty Facts) saat tidak ditemukan di sumber utama & field opsional kosong aman', async () => {
    const sumberDipanggil = [];
    const service = buatBarcodeLookupService({
      fetchFn: async (url) => {
        sumberDipanggil.push(url);
        if (url.includes('openfoodfacts.org')) {
          return buatResponMock(404, { status: 0 });
        }
        return buatResponMock(200, {
          status: 1,
          product: {
            product_name: 'Sabun Cair Lembut',
            image_url: 'javascript:alert(1)', // URL berbahaya wajib ditolak
          },
        });
      },
    });

    const hasil = await service.cariBarcode('8991112223334');
    assert.equal(sumberDipanggil.length, 2);
    assert.equal(hasil.ditemukan, true);
    assert.equal(hasil.sumber, 'Open Beauty Facts');
    assert.equal(hasil.nama, 'Sabun Cair Lembut');
    assert.equal(hasil.merek, '');
    assert.equal(hasil.kategori, '');
    assert.equal(hasil.gambar, '');
  });

  it('menangani tidak ditemukan, respons JSON rusak, HTTP 500, timeout, dan jaringan terputus', async () => {
    // Tidak ditemukan di semua sumber
    const svcKosong = buatBarcodeLookupService({
      fetchFn: async () => buatResponMock(404, { status: 0 }),
    });
    const resKosong = await svcKosong.cariBarcode('9999999999999');
    assert.equal(resKosong.ditemukan, false);
    assert.equal(resKosong.layananTersedia, true);

    // JSON tidak valid
    const svcJsonRusak = buatBarcodeLookupService({
      fetchFn: async () => buatResponMock(200, 'INVALID_JSON'),
    });
    const resRusak = await svcJsonRusak.cariBarcode('1111111111111');
    assert.equal(resRusak.ditemukan, false);
    assert.equal(resRusak.layananTersedia, false);

    // HTTP 500
    const svc500 = buatBarcodeLookupService({
      fetchFn: async () => buatResponMock(500, {}),
    });
    const res500 = await svc500.cariBarcode('2222222222222');
    assert.equal(res500.layananTersedia, false);

    // Timeout
    const svcTimeout = buatBarcodeLookupService({
      timeoutMs: 30,
      fetchFn: (_url, opts) =>
        new Promise((_resolve, reject) => {
          opts.signal.addEventListener('abort', () => {
            reject(new Error('Aborted'));
          });
        }),
    });
    const resTimeout = await svcTimeout.cariBarcode('3333333333333');
    assert.equal(resTimeout.layananTersedia, false);

    // Koneksi terputus
    const svcOffline = buatBarcodeLookupService({
      fetchFn: async () => {
        throw new TypeError('fetch failed');
      },
    });
    const resOffline = await svcOffline.cariBarcode('4444444444444');
    assert.equal(resOffline.layananTersedia, false);
  });

  it('cache TTL: ditemukan di-cache, kedaluwarsa memuat ulang, tidak ditemukan TTL lebih pendek, error jaringan TIDAK di-cache', async () => {
    let jam = 1000000;
    let jumlahFetch = 0;
    let modeOffline = false;

    const service = buatBarcodeLookupService({
      waktuSekarang: () => jam,
      ttlDitemukanMs: 60000,
      ttlTidakDitemukanMs: 10000,
      fetchFn: async (url) => {
        jumlahFetch += 1;
        if (modeOffline) {
          throw new Error('Network down');
        }
        if (url.includes('5555555555555') && url.includes('openfoodfacts.org')) {
          return buatResponMock(200, {
            status: 1,
            product: { product_name: 'Kopi Tubruk' },
          });
        }
        return buatResponMock(404, { status: 0 });
      },
    });

    // 1. Lookup pertama -> fetch eksternal
    const a1 = await service.cariBarcode('5555555555555');
    assert.equal(a1.ditemukan, true);
    assert.equal(a1.dariCache, false);
    assert.equal(jumlahFetch, 1);

    // 2. Lookup kedua sebelum TTL habis -> pakai cache (tanpa fetch baru)
    jam += 30000;
    const a2 = await service.cariBarcode('5555555555555');
    assert.equal(a2.dariCache, true);
    assert.equal(jumlahFetch, 1);

    // 3. Setelah TTL habis -> fetch ulang
    jam += 40000;
    const a3 = await service.cariBarcode('5555555555555');
    assert.equal(a3.dariCache, false);
    assert.equal(jumlahFetch, 2);

    // 4. Tidak ditemukan memiliki TTL lebih pendek (10 detik)
    const nf1 = await service.cariBarcode('0000000000000');
    assert.equal(nf1.ditemukan, false);
    const fetchSetelahNf1 = jumlahFetch;
    jam += 5000;
    const nf2 = await service.cariBarcode('0000000000000');
    assert.equal(nf2.dariCache, true);
    assert.equal(jumlahFetch, fetchSetelahNf1);
    jam += 6000; // lewat 10 detik
    const nf3 = await service.cariBarcode('0000000000000');
    assert.equal(nf3.dariCache, false);
    assert.ok(jumlahFetch > fetchSetelahNf1);

    // 5. Error jaringan tidak di-cache secara permanen
    modeOffline = true;
    const err1 = await service.cariBarcode('7777777777777');
    assert.equal(err1.layananTersedia, false);
    const fetchSetelahErr = jumlahFetch;
    modeOffline = false;
    const err2 = await service.cariBarcode('7777777777777');
    assert.equal(err2.layananTersedia, true);
    assert.ok(jumlahFetch > fetchSetelahErr);
  });

  it('endpoint GET /api/barang/barcode/:barcode/lookup: 401 anon, 403 kasir, 200 admin, 503 bila offline, tanpa tabrakan rute internal', async () => {
    let simulasiOffline = false;
    const mockLookup = buatBarcodeLookupService({
      fetchFn: async (url) => {
        if (simulasiOffline) throw new Error('offline');
        if (url.includes('8991002101005') && url.includes('openfoodfacts.org')) {
          return buatResponMock(200, {
            status: 1,
            product: { product_name: 'Teh Botol', brands: 'Sosro', quantity: '450 ml' },
          });
        }
        return buatResponMock(404, { status: 0 });
      },
    });

    const ctx = await mulaiServerUji({ barcodeLookupService: mockLookup });
    try {
      const cookieAdmin = (await ctx.loginSebagai('admin', 'Admin#12345')).cookie;
      const cookieKasir = (await ctx.loginSebagai('rafid.hakim', 'password')).cookie;

      const anon = await ctx.kirim('/api/barang/barcode/8991002101005/lookup');
      assert.equal(anon.status, 401);

      const kasir = await ctx.kirim('/api/barang/barcode/8991002101005/lookup', {
        cookie: cookieKasir,
      });
      assert.equal(kasir.status, 403);

      const adminOk = await ctx.kirim('/api/barang/barcode/8991002101005/lookup', {
        cookie: cookieAdmin,
      });
      assert.equal(adminOk.status, 200);
      assert.equal(adminOk.json.ditemukan, true);
      assert.equal(adminOk.json.nama, 'Teh Botol');
      assert.equal(adminOk.json.merek, 'Sosro');

      // Pastikan endpoint internal GET /api/barang/barcode/:barcode tidak tertabrak
      const internal404 = await ctx.kirim('/api/barang/barcode/8991002101005', {
        cookie: cookieKasir,
      });
      assert.equal(internal404.status, 404);
      assert.equal(internal404.json.pesan, 'Barcode belum terdaftar.');

      // Saat layanan eksternal offline -> 503
      simulasiOffline = true;
      const offlineRes = await ctx.kirim('/api/barang/barcode/8990000000001/lookup', {
        cookie: cookieAdmin,
      });
      assert.equal(offlineRes.status, 503);
      assert.equal(offlineRes.json.layananTersedia, false);
    } finally {
      await ctx.tutup();
    }
  });
});

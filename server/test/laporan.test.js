import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { mulaiServerUji } from './helper.js';
import { buatBarangRepo } from '../src/db/barangRepo.js';
import { buatTransaksiRepo } from '../src/db/transaksiRepo.js';
import { buatPenggunaRepo } from '../src/db/penggunaRepo.js';
import { buatTransaksiService } from '../src/services/transaksiService.js';
import { hitungRentangPeriode } from '../src/utils/waktu.js';

describe('Endpoint Laporan (Mingguan, Bulanan, WIB, dan Ekspor Excel)', () => {
  let ctx;
  let cookieAdmin;
  let cookieKasir;
  let transaksiService;
  let adminUser;

  beforeEach(async () => {
    ctx = await mulaiServerUji();
    cookieAdmin = (await ctx.loginSebagai('admin', 'Admin#12345')).cookie;
    cookieKasir = (await ctx.loginSebagai('rafid.hakim', 'password')).cookie;

    const barangRepo = buatBarangRepo(ctx.db);
    const transaksiRepo = buatTransaksiRepo(ctx.db);
    const penggunaRepo = buatPenggunaRepo(ctx.db);
    transaksiService = buatTransaksiService({ barangRepo, transaksiRepo });
    adminUser = penggunaRepo.cariByUsername('admin');
  });

  afterEach(async () => {
    await ctx.tutup();
  });

  it('hak akses: tanpa login 401, kasir 403 untuk semua jenis & ekspor, admin 200', async () => {
    const jenisList = ['barang-masuk', 'barang-keluar', 'omset', 'keuntungan'];
    for (const jenis of jenisList) {
      const qs = 'periode=mingguan&tanggal=2026-12-20';

      const anon = await ctx.kirim(`/api/laporan/${jenis}?${qs}`);
      assert.equal(anon.status, 401);

      const kasirJson = await ctx.kirim(`/api/laporan/${jenis}?${qs}`, {
        cookie: cookieKasir,
      });
      assert.equal(kasirJson.status, 403);

      const kasirXlsx = await ctx.kirim(`/api/laporan/${jenis}/ekspor?${qs}`, {
        cookie: cookieKasir,
      });
      assert.equal(kasirXlsx.status, 403);

      const adminJson = await ctx.kirim(`/api/laporan/${jenis}?${qs}`, {
        cookie: cookieAdmin,
      });
      assert.equal(adminJson.status, 200);
    }
  });

  it('validasi parameter query mengembalikan 400 dengan pesan persis', async () => {
    const kasus = [
      {
        url: '/api/laporan/tidak-ada?periode=mingguan&tanggal=2026-12-20',
        pesan: 'Jenis laporan tidak dikenal.',
      },
      {
        url: '/api/laporan/omset?periode=tahunan&tanggal=2026-12-20',
        pesan: 'Periode harus mingguan atau bulanan.',
      },
      {
        url: '/api/laporan/omset?periode=mingguan',
        pesan: 'Tanggal tidak valid.',
      },
      {
        url: '/api/laporan/omset?periode=mingguan&tanggal=2026-02-30',
        pesan: 'Tanggal tidak valid.',
      },
      {
        url: '/api/laporan/omset?periode=bulanan',
        pesan: 'Bulan tidak valid.',
      },
      {
        url: '/api/laporan/omset?periode=bulanan&bulan=2026-13',
        pesan: 'Bulan tidak valid.',
      },
    ];

    for (const uji of kasus) {
      const res = await ctx.kirim(uji.url, { cookie: cookieAdmin });
      assert.equal(res.status, 400);
      assert.equal(res.json.pesan, uji.pesan);
    }
  });

  it('perhitungan rentang periode mingguan (termasuk lintas bulan/tahun) dan bulanan (termasuk kabisat 2028)', () => {
    const m1 = hitungRentangPeriode({ periode: 'mingguan', tanggal: '2026-12-20' });
    assert.deepEqual(m1, {
      dari: '2026-12-14',
      sampai: '2026-12-20',
      label: 'Minggu 14-20 Desember 2026',
    });

    const m2 = hitungRentangPeriode({ periode: 'mingguan', tanggal: '2026-12-14' });
    assert.deepEqual(m2, m1);

    const m3 = hitungRentangPeriode({ periode: 'mingguan', tanggal: '2026-12-21' });
    assert.deepEqual(m3, {
      dari: '2026-12-21',
      sampai: '2026-12-27',
      label: 'Minggu 21-27 Desember 2026',
    });

    const lintasTahun = hitungRentangPeriode({
      periode: 'mingguan',
      tanggal: '2026-12-30',
    });
    assert.deepEqual(lintasTahun, {
      dari: '2026-12-28',
      sampai: '2027-01-03',
      label: '28 Desember 2026 - 3 Januari 2027',
    });

    const feb2026 = hitungRentangPeriode({ periode: 'bulanan', bulan: '2026-02' });
    assert.deepEqual(feb2026, {
      dari: '2026-02-01',
      sampai: '2026-02-28',
      label: 'Februari 2026',
    });

    const feb2028 = hitungRentangPeriode({ periode: 'bulanan', bulan: '2028-02' });
    assert.deepEqual(feb2028, {
      dari: '2028-02-01',
      sampai: '2028-02-29',
      label: 'Februari 2028',
    });
  });

  it('batas WIB: 2026-12-20T16:59:59Z masuk 20 Des (minggu 14-20) dan 17:00:00Z masuk 21 Des (minggu 21-27)', async () => {
    // 2026-12-20 23:59:59 WIB
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B001', jumlah: 1 }], uangDibayar: 14000 },
      adminUser,
      { tanggalOverride: '2026-12-20T16:59:59.000Z' }
    );
    // 2026-12-21 00:00:00 WIB
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B002', jumlah: 1 }], uangDibayar: 18000 },
      adminUser,
      { tanggalOverride: '2026-12-20T17:00:00.000Z' }
    );

    const minggu1 = await ctx.kirim(
      '/api/laporan/omset?periode=mingguan&tanggal=2026-12-20',
      { cookie: cookieAdmin }
    );
    assert.equal(minggu1.status, 200);
    assert.equal(minggu1.json.ringkasan.jumlahTransaksi, 1);
    assert.equal(minggu1.json.ringkasan.omsetBersih, 14000);
    assert.equal(minggu1.json.baris[0].tanggal, '2026-12-20');
    assert.equal(minggu1.json.baris[0].jam, '23:59');

    const minggu2 = await ctx.kirim(
      '/api/laporan/omset?periode=mingguan&tanggal=2026-12-21',
      { cookie: cookieAdmin }
    );
    assert.equal(minggu2.status, 200);
    assert.equal(minggu2.json.ringkasan.jumlahTransaksi, 1);
    assert.equal(minggu2.json.ringkasan.omsetBersih, 18000);
    assert.equal(minggu2.json.baris[0].tanggal, '2026-12-21');
    assert.equal(minggu2.json.baris[0].jam, '00:00');
  });

  it('data uji deterministik minggu 14-20 Des 2026: semua angka omset, keuntungan, barang-keluar, barang-masuk & snapshot HPP cocok persis', async () => {
    // Transaksi di luar periode (10 Des 2026 WIB) — tidak boleh masuk minggu 14-20
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B005', jumlah: 2 }], uangDibayar: 10000 },
      adminUser,
      { tanggalOverride: '2026-12-10T03:00:00.000Z' }
    );

    // 4 transaksi deterministik pada minggu 14-20 Des 2026 (WIB)
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B001', jumlah: 2 }], uangDibayar: 30000 },
      adminUser,
      { tanggalOverride: '2026-12-15T03:00:00.000Z' }
    );
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B004', jumlah: 3 }], uangDibayar: 100000 },
      adminUser,
      { tanggalOverride: '2026-12-16T04:00:00.000Z' }
    );
    transaksiService.buatTransaksi(
      {
        items: [
          { kode: 'B002', jumlah: 2 },
          { kode: 'B004', jumlah: 3 },
        ],
        uangDibayar: 150000,
      },
      adminUser,
      { tanggalOverride: '2026-12-17T05:00:00.000Z' }
    );
    transaksiService.buatTransaksi(
      { items: [{ kode: 'B004', jumlah: 10 }], uangDibayar: 300000 },
      adminUser,
      { tanggalOverride: '2026-12-18T06:00:00.000Z' }
    );

    // Catat barang masuk 20 B001 harga beli 12500 pada 2026-12-16 (mengubah harga_beli B001 setelah T1!)
    const bmRes = await ctx.kirim('/api/barang-masuk', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        kode: 'B001',
        jumlah: 20,
        hargaBeli: 12500,
        tanggal: '2026-12-16',
        catatan: '=SUM(A1:A5)', // uji keamanan teks berawalan "="
      },
    });
    assert.equal(bmRes.status, 201);

    const qs = 'periode=mingguan&tanggal=2026-12-20';

    // 1. Omset
    const omset = await ctx.kirim(`/api/laporan/omset?${qs}`, { cookie: cookieAdmin });
    assert.deepEqual(omset.json.ringkasan, {
      jumlahTransaksi: 4,
      penjualanKotor: 512000,
      totalDiskon: 36520,
      omsetBersih: 475480,
      rataRataTransaksi: 118870,
    });
    assert.equal(omset.json.rekap.length, 7);

    // 2. Keuntungan (memastikan snapshot HPP T1 tetap 12000, bukan 12500)
    const untung = await ctx.kirim(`/api/laporan/keuntungan?${qs}`, {
      cookie: cookieAdmin,
    });
    assert.deepEqual(untung.json.ringkasan, {
      jumlahTransaksi: 4,
      omsetBersih: 475480,
      hpp: 456000,
      keuntungan: 19480,
      marginPersen: 4.1,
    });
    assert.deepEqual(
      untung.json.baris.map((b) => b.keuntungan),
      [4000, 6480, 7000, 2000]
    );

    // 3. Barang Keluar
    const keluar = await ctx.kirim(`/api/laporan/barang-keluar?${qs}`, {
      cookie: cookieAdmin,
    });
    assert.deepEqual(keluar.json.ringkasan, {
      jumlahTransaksi: 4,
      jumlahJenisProduk: 3,
      totalUnit: 20,
      penjualanKotor: 512000,
    });
    assert.deepEqual(keluar.json.rekap, [
      { kode: 'B004', nama: 'Telur 1 kg', totalJumlah: 16, totalPenjualan: 448000 },
      { kode: 'B001', nama: 'Beras 1 kg', totalJumlah: 2, totalPenjualan: 28000 },
      { kode: 'B002', nama: 'Minyak Goreng 1 L', totalJumlah: 2, totalPenjualan: 36000 },
    ]);

    // 4. Barang Masuk
    const masuk = await ctx.kirim(`/api/laporan/barang-masuk?${qs}`, {
      cookie: cookieAdmin,
    });
    assert.deepEqual(masuk.json.ringkasan, {
      jumlahCatatan: 1,
      totalUnit: 20,
      totalNilai: 250000,
    });
    assert.equal(masuk.json.rekap[0].rataHargaBeli, 12500);

    // 5. Uji Ekspor Excel (.xlsx) untuk semua 4 jenis laporan (desain 2-sheet profesional)

    // 5a. Keuntungan
    const resXlsxUntung = await fetch(
      `${ctx.baseUrl}/api/laporan/keuntungan/ekspor?${qs}`,
      { headers: { Cookie: cookieAdmin } }
    );
    assert.equal(resXlsxUntung.status, 200);
    assert.match(
      resXlsxUntung.headers.get('content-type'),
      /spreadsheetml\.sheet/
    );
    assert.match(
      resXlsxUntung.headers.get('content-disposition'),
      /KasirKu_Keuntungan_Mingguan_2026-12-14_sd_2026-12-20\.xlsx/
    );
    assert.equal(resXlsxUntung.headers.get('cache-control'), 'no-store');

    const wbUntung = new ExcelJS.Workbook();
    await wbUntung.xlsx.load(await resXlsxUntung.arrayBuffer());
    assert.deepEqual(
      wbUntung.worksheets.map((ws) => ws.name),
      ['Ringkasan Keuntungan', 'Detail Keuntungan']
    );

    const sheetRingUntung = wbUntung.getWorksheet('Ringkasan Keuntungan');
    assert.equal(sheetRingUntung.getRow(1).getCell(1).value, 'KasirKu');
    assert.equal(sheetRingUntung.getRow(2).getCell(1).value, 'Laporan Keuntungan');
    assert.equal(sheetRingUntung.getRow(5).getCell(2).value, 'Admin Toko');
    // Baris 12 adalah Persentase Keuntungan (Margin) dengan format 0.00%
    assert.equal(sheetRingUntung.getRow(11).getCell(2).value, 19480);
    assert.equal(sheetRingUntung.getRow(12).getCell(2).value, 0.041);
    assert.equal(sheetRingUntung.getRow(12).getCell(2).numFmt, '0.00%');

    const sheetDetailUntung = wbUntung.getWorksheet('Detail Keuntungan');
    assert.equal(sheetDetailUntung.views[0].ySplit, 7);
    assert.ok(sheetDetailUntung.autoFilter);
    assert.deepEqual(
      sheetDetailUntung.getRow(7).values.slice(1),
      [
        'No',
        'Tanggal',
        'No. Transaksi',
        'Nama Barang',
        'Qty',
        'Harga Jual Satuan',
        'Harga Modal Satuan',
        'Total Penjualan',
        'Total Modal',
        'Keuntungan',
      ]
    );
    // 5 item terjual pada 4 transaksi -> baris data 8..12, baris 8 adalah B001 (snapshot modal 12000)
    assert.ok(sheetDetailUntung.getRow(8).getCell(2).value instanceof Date);
    assert.equal(sheetDetailUntung.getRow(8).getCell(7).value, 12000);
    // Baris 13 = TOTAL (SEBELUM DISKON), 14 = TOTAL DISKON TRANSAKSI, 15 = TOTAL KEUNTUNGAN BERSIH
    assert.equal(sheetDetailUntung.getRow(13).getCell(1).value, 'TOTAL (SEBELUM DISKON)');
    assert.equal(sheetDetailUntung.getRow(14).getCell(8).value, -36520);
    assert.equal(sheetDetailUntung.getRow(15).getCell(1).value, 'TOTAL KEUNTUNGAN BERSIH');
    assert.equal(sheetDetailUntung.getRow(15).getCell(8).result, 475480);
    assert.equal(sheetDetailUntung.getRow(15).getCell(9).result, 456000);
    assert.equal(sheetDetailUntung.getRow(15).getCell(10).result, 19480);

    // 5b. Barang Masuk (termasuk keamanan "=SUM(A1:A5)" tersimpan sebagai string biasa)
    const resXlsxMasuk = await fetch(
      `${ctx.baseUrl}/api/laporan/barang-masuk/ekspor?${qs}`,
      { headers: { Cookie: cookieAdmin } }
    );
    const wbMasuk = new ExcelJS.Workbook();
    await wbMasuk.xlsx.load(await resXlsxMasuk.arrayBuffer());
    assert.deepEqual(
      wbMasuk.worksheets.map((ws) => ws.name),
      ['Ringkasan Barang Masuk', 'Detail Barang Masuk']
    );
    const sheetDetailMasuk = wbMasuk.getWorksheet('Detail Barang Masuk');
    assert.deepEqual(
      sheetDetailMasuk.getRow(7).values.slice(1),
      [
        'No',
        'Tanggal',
        'Nama Barang',
        'Barcode',
        'Qty Masuk',
        'Harga Beli Satuan',
        'Total Pembelian',
        'Catatan',
        'Dicatat Oleh',
      ]
    );
    const selCatatan = sheetDetailMasuk.getRow(8).getCell(8);
    assert.equal(selCatatan.type, ExcelJS.ValueType.String);
    assert.equal(selCatatan.value, '=SUM(A1:A5)');
    assert.equal(selCatatan.formula, undefined);
    assert.equal(sheetDetailMasuk.getRow(9).getCell(5).result, 20);
    assert.equal(sheetDetailMasuk.getRow(9).getCell(7).result, 250000);

    // 5c. Barang Keluar
    const resXlsxKeluar = await fetch(
      `${ctx.baseUrl}/api/laporan/barang-keluar/ekspor?${qs}`,
      { headers: { Cookie: cookieAdmin } }
    );
    const wbKeluar = new ExcelJS.Workbook();
    await wbKeluar.xlsx.load(await resXlsxKeluar.arrayBuffer());
    assert.deepEqual(
      wbKeluar.worksheets.map((ws) => ws.name),
      ['Ringkasan Barang Keluar', 'Detail Barang Keluar']
    );
    const sheetDetailKeluar = wbKeluar.getWorksheet('Detail Barang Keluar');
    assert.deepEqual(
      sheetDetailKeluar.getRow(7).values.slice(1),
      [
        'No',
        'Tanggal',
        'No. Transaksi',
        'Nama Barang',
        'Barcode',
        'Qty Keluar',
        'Harga Jual Satuan',
        'Subtotal',
        'Kasir',
      ]
    );
    assert.equal(sheetDetailKeluar.getRow(8).getCell(9).value, 'Admin Toko');
    assert.equal(sheetDetailKeluar.getRow(13).getCell(6).result, 20);
    assert.equal(sheetDetailKeluar.getRow(13).getCell(8).result, 512000);

    // 5d. Omzet
    const resXlsxOmset = await fetch(
      `${ctx.baseUrl}/api/laporan/omset/ekspor?${qs}`,
      { headers: { Cookie: cookieAdmin } }
    );
    const wbOmset = new ExcelJS.Workbook();
    await wbOmset.xlsx.load(await resXlsxOmset.arrayBuffer());
    assert.deepEqual(
      wbOmset.worksheets.map((ws) => ws.name),
      ['Ringkasan Omzet', 'Detail Omzet']
    );
    const sheetDetailOmset = wbOmset.getWorksheet('Detail Omzet');
    assert.deepEqual(
      sheetDetailOmset.getRow(7).values.slice(1),
      [
        'No',
        'Tanggal',
        'No. Transaksi',
        'Nama Barang',
        'Qty',
        'Harga Jual Satuan',
        'Subtotal',
        'Kasir',
      ]
    );
    assert.equal(sheetDetailOmset.getRow(13).getCell(7).result, 512000);
    assert.equal(sheetDetailOmset.getRow(14).getCell(7).value, -36520);
    assert.equal(sheetDetailOmset.getRow(15).getCell(1).value, 'TOTAL OMZET BERSIH');
    assert.equal(sheetDetailOmset.getRow(15).getCell(7).result, 475480);

    // 6. Periode tanpa data tetap mengembalikan JSON valid & Excel valid
    const kosongJson = await ctx.kirim(
      '/api/laporan/omset?periode=bulanan&bulan=2025-01',
      { cookie: cookieAdmin }
    );
    assert.equal(kosongJson.status, 200);
    assert.equal(kosongJson.json.ringkasan.jumlahTransaksi, 0);
    assert.equal(kosongJson.json.rekap.length, 31);
    assert.equal(kosongJson.json.baris.length, 0);

    const kosongXlsx = await fetch(
      `${ctx.baseUrl}/api/laporan/omset/ekspor?periode=bulanan&bulan=2025-01`,
      { headers: { Cookie: cookieAdmin } }
    );
    assert.equal(kosongXlsx.status, 200);
    assert.match(
      kosongXlsx.headers.get('content-disposition'),
      /KasirKu_Omset_Bulanan_2025-01\.xlsx/
    );
    const wbKosong = new ExcelJS.Workbook();
    await wbKosong.xlsx.load(await kosongXlsx.arrayBuffer());
    assert.equal(
      wbKosong.getWorksheet('Detail Omzet').getRow(8).getCell(1).value,
      'Tidak ada data pada periode ini.'
    );
  });
});

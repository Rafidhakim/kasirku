import ExcelJS from 'exceljs';
import { formatWaktuWibLengkap } from '../utils/waktu.js';

const FORMAT_RUPIAH = '"Rp" #,##0';
const FORMAT_ANGKA = '#,##0';
const FORMAT_PERSEN_ANGKA = '0.0"%"';
const FORMAT_TANGGAL = 'dd/mm/yyyy';

const BORDER_TIPIS = {
  top: { style: 'thin', color: { argb: 'FFD0D7E5' } },
  left: { style: 'thin', color: { argb: 'FFD0D7E5' } },
  bottom: { style: 'thin', color: { argb: 'FFD0D7E5' } },
  right: { style: 'thin', color: { argb: 'FFD0D7E5' } },
};

const JUDUL_JENIS = {
  'barang-masuk': 'Laporan Barang Masuk',
  'barang-keluar': 'Laporan Barang Keluar',
  omset: 'Laporan Omset',
  keuntungan: 'Laporan Keuntungan',
};

const NAMA_FILE_JENIS = {
  'barang-masuk': 'BarangMasuk',
  'barang-keluar': 'BarangKeluar',
  omset: 'Omset',
  keuntungan: 'Keuntungan',
};

// Mengubah string "YYYY-MM-DD" (WIB) menjadi objek Date UTC tanpa pergeseran zona waktu
function ymdKeExcelDate(ymd) {
  const [tahun, bulan, hari] = String(ymd).split('-').map(Number);
  return new Date(Date.UTC(tahun, bulan - 1, hari));
}

// Konversi indeks kolom berbasis 1 ke huruf kolom Excel (1 -> A, 2 -> B, dst.)
function hurufKolom(indeks1) {
  let n = indeks1;
  let hasil = '';
  while (n > 0) {
    const sisa = (n - 1) % 26;
    hasil = String.fromCharCode(65 + sisa) + hasil;
    n = Math.floor((n - 1) / 26);
  }
  return hasil;
}

// Menulis teks dari database secara aman sebagai string biasa (bukan rumus Excel)
function teksAman(nilai) {
  return String(nilai ?? '');
}

function gayaHeaderRow(row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF12295A' },
  };
  row.alignment = { vertical: 'middle', horizontal: 'center' };
  row.height = 24;
  row.eachCell((cell) => {
    cell.border = BORDER_TIPIS;
  });
}

function gayaBarisData(row, definisiKolom) {
  row.eachCell({ includeEmpty: true }, (cell, colIdx) => {
    const def = definisiKolom[colIdx - 1];
    cell.border = BORDER_TIPIS;
    if (!def) return;
    if (def.tipe === 'rupiah') {
      cell.numFmt = FORMAT_RUPIAH;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (def.tipe === 'angka') {
      cell.numFmt = FORMAT_ANGKA;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (def.tipe === 'persen') {
      cell.numFmt = FORMAT_PERSEN_ANGKA;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    } else if (def.tipe === 'tanggal') {
      cell.numFmt = FORMAT_TANGGAL;
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    } else if (def.tipe === 'jam') {
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    } else {
      cell.alignment = { horizontal: 'left', vertical: 'middle' };
    }
  });
}

function buatSheetTabel(workbook, namaSheet, definisiKolom, dataBaris, opsiTotal = {}) {
  const sheet = workbook.addWorksheet(namaSheet);
  sheet.columns = definisiKolom.map((k) => ({
    header: k.header,
    key: k.key,
    width: k.width || 16,
  }));

  gayaHeaderRow(sheet.getRow(1));
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  if (dataBaris.length === 0) {
    const kosongRow = sheet.addRow(['Tidak ada data pada periode ini.']);
    kosongRow.getCell(1).font = { italic: true, color: { argb: 'FF5B6785' } };
    sheet.mergeCells(2, 1, 2, definisiKolom.length);
    return sheet;
  }

  for (let i = 0; i < dataBaris.length; i += 1) {
    const item = dataBaris[i];
    const nilaiBaris = definisiKolom.map((def) => {
      const mentah = item[def.key];
      if (def.tipe === 'tanggal') return ymdKeExcelDate(mentah);
      if (def.tipe === 'rupiah' || def.tipe === 'angka' || def.tipe === 'persen') {
        return Number(mentah || 0);
      }
      return teksAman(mentah);
    });
    const row = sheet.addRow(nilaiBaris);
    gayaBarisData(row, definisiKolom);
  }

  // Baris TOTAL memakai rumus =SUM(...) beserta hasil kalkulasi agar tampil benar di semua penampil
  const barisMulai = 2;
  const barisAkhir = dataBaris.length + 1;
  const barisTotalIdx = barisAkhir + 1;

  const nilaiTotal = definisiKolom.map((def, idx) => {
    if (idx === 0) return 'TOTAL';
    if (def.jumlahkan) {
      const col = hurufKolom(idx + 1);
      const hasil = dataBaris.reduce((acc, r) => acc + Number(r[def.key] || 0), 0);
      return {
        formula: `SUM(${col}${barisMulai}:${col}${barisAkhir})`,
        result: hasil,
      };
    }
    if (def.rumusMargin && opsiTotal.omsetCol && opsiTotal.keuntunganCol) {
      const colOmset = hurufKolom(opsiTotal.omsetCol);
      const colUntung = hurufKolom(opsiTotal.keuntunganCol);
      const totOmset = dataBaris.reduce(
        (acc, r) => acc + Number(r.omsetBersih || 0),
        0
      );
      const totUntung = dataBaris.reduce(
        (acc, r) => acc + Number(r.keuntungan || 0),
        0
      );
      const hasilMargin =
        totOmset === 0 ? 0 : Math.round((totUntung / totOmset) * 1000) / 10;
      return {
        formula: `IF(${colOmset}${barisTotalIdx}=0,0,ROUND(${colUntung}${barisTotalIdx}/${colOmset}${barisTotalIdx}*100,1))`,
        result: hasilMargin,
      };
    }
    return '';
  });

  const totalRow = sheet.addRow(nilaiTotal);
  totalRow.font = { bold: true };
  totalRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF2EFE7' },
  };
  gayaBarisData(totalRow, definisiKolom);
  totalRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };

  return sheet;
}

function buatSheetRingkasan(workbook, laporan, namaPembuat) {
  const sheet = workbook.addWorksheet('Ringkasan');
  sheet.columns = [
    { width: 28 },
    { width: 34 },
  ];

  const judulRow = sheet.addRow(['KasirKu']);
  judulRow.font = { bold: true, size: 16, color: { argb: 'FF12295A' } };

  const subRow = sheet.addRow([JUDUL_JENIS[laporan.jenis] || 'Laporan']);
  subRow.font = { bold: true, size: 12, color: { argb: 'FF12295A' } };

  sheet.addRow(['Periode', `${laporan.label} (${laporan.dari} s.d. ${laporan.sampai})`]);
  sheet.addRow(['Dibuat pada', formatWaktuWibLengkap()]);
  sheet.addRow(['Dibuat oleh', teksAman(namaPembuat)]);
  sheet.addRow([]);

  const headerRow = sheet.addRow(['Keterangan', 'Nilai']);
  gayaHeaderRow(headerRow);
  sheet.views = [{ state: 'frozen', ySplit: 7 }];

  const r = laporan.ringkasan;
  let daftarRingkasan = [];

  if (laporan.jenis === 'barang-masuk') {
    daftarRingkasan = [
      ['Jumlah Catatan', r.jumlahCatatan, 'angka'],
      ['Total Unit Masuk', r.totalUnit, 'angka'],
      ['Total Nilai Pembelian', r.totalNilai, 'rupiah'],
    ];
  } else if (laporan.jenis === 'barang-keluar') {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Total Unit Keluar', r.totalUnit, 'angka'],
      ['Penjualan Kotor', r.penjualanKotor, 'rupiah'],
    ];
  } else if (laporan.jenis === 'omset') {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Penjualan Kotor', r.penjualanKotor, 'rupiah'],
      ['Total Diskon', r.totalDiskon, 'rupiah'],
      ['Omset Bersih', r.omsetBersih, 'rupiah'],
      ['Rata-rata per Transaksi', r.rataRataTransaksi, 'rupiah'],
    ];
  } else {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Omset Bersih', r.omsetBersih, 'rupiah'],
      ['HPP (Modal)', r.hpp, 'rupiah'],
      ['Keuntungan', r.keuntungan, 'rupiah'],
      ['Margin (%)', r.marginPersen, 'persen'],
    ];
  }

  for (let i = 0; i < daftarRingkasan.length; i += 1) {
    const [label, nilai, tipe] = daftarRingkasan[i];
    const row = sheet.addRow([label, Number(nilai || 0)]);
    row.getCell(1).border = BORDER_TIPIS;
    row.getCell(2).border = BORDER_TIPIS;
    row.getCell(1).font = { bold: true };
    if (tipe === 'rupiah') {
      row.getCell(2).numFmt = FORMAT_RUPIAH;
    } else if (tipe === 'persen') {
      row.getCell(2).numFmt = FORMAT_PERSEN_ANGKA;
    } else {
      row.getCell(2).numFmt = FORMAT_ANGKA;
    }
    row.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
  }
}

/**
 * Membuat nama file Excel yang aman dan informatif sesuai jenis dan periode.
 */
export function buatNamaFileExcel(laporan) {
  const segmenJenis = NAMA_FILE_JENIS[laporan.jenis] || 'Laporan';
  if (laporan.periode === 'bulanan') {
    const bulan = laporan.dari.slice(0, 7);
    return `KasirKu_${segmenJenis}_Bulanan_${bulan}.xlsx`;
  }
  return `KasirKu_${segmenJenis}_Mingguan_${laporan.dari}_sd_${laporan.sampai}.xlsx`;
}

/**
 * Menghasilkan buffer berkas Excel (.xlsx) berisi 3 lembar: Ringkasan, Rekap, dan Detail.
 */
export async function buatBufferExcelLaporan(laporan, namaPembuat) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = teksAman(namaPembuat || 'KasirKu');
  workbook.created = new Date();

  buatSheetRingkasan(workbook, laporan, namaPembuat);

  if (laporan.jenis === 'barang-masuk') {
    buatSheetTabel(
      workbook,
      'Rekap',
      [
        { header: 'Kode', key: 'kode', width: 12, tipe: 'teks' },
        { header: 'Nama Barang', key: 'nama', width: 28, tipe: 'teks' },
        { header: 'Total Jumlah', key: 'totalJumlah', width: 15, tipe: 'angka', jumlahkan: true },
        { header: 'Total Nilai', key: 'totalNilai', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Rata-rata Harga Beli', key: 'rataHargaBeli', width: 22, tipe: 'rupiah' },
      ],
      laporan.rekap
    );

    buatSheetTabel(
      workbook,
      'Detail',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Kode', key: 'kode', width: 12, tipe: 'teks' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Jumlah', key: 'jumlah', width: 12, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Beli', key: 'hargaBeli', width: 16, tipe: 'rupiah' },
        { header: 'Total Nilai', key: 'totalNilai', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Catatan', key: 'catatan', width: 28, tipe: 'teks' },
        { header: 'Petugas', key: 'pencatat', width: 20, tipe: 'teks' },
      ],
      laporan.baris
    );
  } else if (laporan.jenis === 'barang-keluar') {
    buatSheetTabel(
      workbook,
      'Rekap',
      [
        { header: 'Kode', key: 'kode', width: 12, tipe: 'teks' },
        { header: 'Nama Barang', key: 'nama', width: 28, tipe: 'teks' },
        { header: 'Total Jumlah', key: 'totalJumlah', width: 15, tipe: 'angka', jumlahkan: true },
        { header: 'Total Penjualan', key: 'totalPenjualan', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      laporan.rekap
    );

    buatSheetTabel(
      workbook,
      'Detail',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Jam', key: 'jam', width: 10, tipe: 'jam' },
        { header: 'No. Struk', key: 'nomor', width: 14, tipe: 'teks' },
        { header: 'Kode', key: 'kode', width: 12, tipe: 'teks' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Jumlah', key: 'jumlah', width: 12, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Satuan', key: 'hargaSatuan', width: 16, tipe: 'rupiah' },
        { header: 'Subtotal', key: 'subtotal', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      laporan.baris
    );
  } else if (laporan.jenis === 'omset') {
    buatSheetTabel(
      workbook,
      'Rekap',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Jumlah Transaksi', key: 'jumlahTransaksi', width: 18, tipe: 'angka', jumlahkan: true },
        { header: 'Penjualan Kotor', key: 'penjualanKotor', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Total Diskon', key: 'totalDiskon', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Omset Bersih', key: 'omsetBersih', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      laporan.rekap
    );

    buatSheetTabel(
      workbook,
      'Detail',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Jam', key: 'jam', width: 10, tipe: 'jam' },
        { header: 'No. Struk', key: 'nomor', width: 14, tipe: 'teks' },
        { header: 'Kasir', key: 'kasir', width: 22, tipe: 'teks' },
        { header: 'Penjualan Kotor', key: 'penjualanKotor', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Diskon (%)', key: 'persenDiskon', width: 13, tipe: 'angka' },
        { header: 'Nilai Diskon', key: 'nilaiDiskon', width: 16, tipe: 'rupiah', jumlahkan: true },
        { header: 'Omset Bersih', key: 'omsetBersih', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      laporan.baris
    );
  } else {
    buatSheetTabel(
      workbook,
      'Rekap',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Jumlah Transaksi', key: 'jumlahTransaksi', width: 18, tipe: 'angka', jumlahkan: true },
        { header: 'Omset Bersih', key: 'omsetBersih', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'HPP (Modal)', key: 'hpp', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Keuntungan', key: 'keuntungan', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Margin (%)', key: 'marginPersen', width: 14, tipe: 'persen', rumusMargin: true },
      ],
      laporan.rekap,
      { omsetCol: 3, keuntunganCol: 5 }
    );

    buatSheetTabel(
      workbook,
      'Detail',
      [
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Jam', key: 'jam', width: 10, tipe: 'jam' },
        { header: 'No. Struk', key: 'nomor', width: 14, tipe: 'teks' },
        { header: 'Omset Bersih', key: 'omsetBersih', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'HPP (Modal)', key: 'hpp', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Keuntungan', key: 'keuntungan', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      laporan.baris
    );
  }

  return workbook.xlsx.writeBuffer();
}

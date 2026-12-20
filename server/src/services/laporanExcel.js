import ExcelJS from 'exceljs';
import { formatWaktuWibLengkap } from '../utils/waktu.js';

const FORMAT_RUPIAH = '"Rp" #,##0';
const FORMAT_ANGKA = '#,##0';
const FORMAT_PERSEN = '0.00%';
const FORMAT_TANGGAL = 'dd/mm/yyyy';
const FORMAT_TANGGAL_WAKTU = 'dd/mm/yyyy hh:mm';

const WARNA_NAVY = 'FF12295A';
const WARNA_PUTIH = 'FFFFFFFF';
const WARNA_ZEBRA = 'FFF7F9FC';
const WARNA_TOTAL = 'FFF2EFE7';
const WARNA_TOTAL_AKHIR = 'FFE6EEF9';
const WARNA_BORDER = 'FFD0D7E5';
const WARNA_BORDER_TOTAL = 'FF12295A';
const WARNA_MUTED = 'FF5B6785';

const FONT_UTAMA = 'Calibri';

const BORDER_TIPIS = {
  top: { style: 'thin', color: { argb: WARNA_BORDER } },
  left: { style: 'thin', color: { argb: WARNA_BORDER } },
  bottom: { style: 'thin', color: { argb: WARNA_BORDER } },
  right: { style: 'thin', color: { argb: WARNA_BORDER } },
};

const BORDER_TOTAL = {
  top: { style: 'thin', color: { argb: WARNA_BORDER_TOTAL } },
  left: { style: 'thin', color: { argb: WARNA_BORDER } },
  bottom: { style: 'double', color: { argb: WARNA_BORDER_TOTAL } },
  right: { style: 'thin', color: { argb: WARNA_BORDER } },
};

const JUDUL_JENIS = {
  'barang-masuk': 'Laporan Barang Masuk',
  'barang-keluar': 'Laporan Barang Keluar',
  omset: 'Laporan Omzet',
  keuntungan: 'Laporan Keuntungan',
};

const NAMA_SHEET_JENIS = {
  'barang-masuk': {
    ringkasan: 'Ringkasan Barang Masuk',
    detail: 'Detail Barang Masuk',
  },
  'barang-keluar': {
    ringkasan: 'Ringkasan Barang Keluar',
    detail: 'Detail Barang Keluar',
  },
  omset: {
    ringkasan: 'Ringkasan Omzet',
    detail: 'Detail Omzet',
  },
  keuntungan: {
    ringkasan: 'Ringkasan Keuntungan',
    detail: 'Detail Keuntungan',
  },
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

// Mengubah string "YYYY-MM-DD" dan "HH:mm" (WIB) menjadi objek Date UTC untuk format dd/mm/yyyy hh:mm
function ymdJamKeExcelDateTime(ymd, jam) {
  const [tahun, bulan, hari] = String(ymd).split('-').map(Number);
  const [hh, mm] = String(jam || '00:00').split(':').map(Number);
  return new Date(Date.UTC(tahun, bulan - 1, hari, hh || 0, mm || 0));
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

// Menambahkan blok identitas laporan standar (baris 1-6) di bagian atas setiap worksheet
function tulisIdentitasLaporan(sheet, laporan, namaPembuat, waktuDibuat, gabungLabelMeta = false) {
  const row1 = sheet.addRow(['KasirKu']);
  row1.font = { name: FONT_UTAMA, bold: true, size: 16, color: { argb: WARNA_NAVY } };
  row1.height = 24;

  const row2 = sheet.addRow([JUDUL_JENIS[laporan.jenis] || 'Laporan KasirKu']);
  row2.font = { name: FONT_UTAMA, bold: true, size: 12, color: { argb: WARNA_NAVY } };
  row2.height = 20;

  const meta = [
    ['Periode', `${laporan.label} (${laporan.dari} s.d. ${laporan.sampai})`],
    ['Dibuat pada', waktuDibuat],
    ['Dibuat oleh', teksAman(namaPembuat || 'Admin')],
  ];
  for (const [label, nilai] of meta) {
    if (gabungLabelMeta) {
      const r = sheet.addRow([label, null, nilai]);
      sheet.mergeCells(r.number, 1, r.number, 2);
      r.getCell(1).font = { name: FONT_UTAMA, bold: true, size: 10, color: { argb: WARNA_MUTED } };
      r.getCell(3).font = { name: FONT_UTAMA, size: 10, color: { argb: WARNA_NAVY } };
      r.height = 18;
    } else {
      const r = sheet.addRow([label, nilai]);
      r.getCell(1).font = { name: FONT_UTAMA, bold: true, size: 10, color: { argb: WARNA_MUTED } };
      r.getCell(2).font = { name: FONT_UTAMA, size: 10, color: { argb: WARNA_NAVY } };
      r.height = 18;
    }
  }

  // Baris pemisah kosong (baris 6)
  const pemisah = sheet.addRow([]);
  pemisah.height = 10;
}

function gayaHeaderRow(row, jumlahKolom) {
  row.height = 26;
  for (let c = 1; c <= jumlahKolom; c += 1) {
    const cell = row.getCell(c);
    cell.font = { name: FONT_UTAMA, bold: true, color: { argb: WARNA_PUTIH }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: WARNA_NAVY },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = BORDER_TIPIS;
  }
}

function terapkanFormatSel(cell, def) {
  if (def.tipe === 'rupiah') {
    cell.numFmt = FORMAT_RUPIAH;
    cell.alignment = { horizontal: 'right', vertical: 'middle' };
  } else if (def.tipe === 'angka') {
    cell.numFmt = FORMAT_ANGKA;
    cell.alignment = { horizontal: 'right', vertical: 'middle' };
  } else if (def.tipe === 'persen') {
    cell.numFmt = FORMAT_PERSEN;
    cell.alignment = { horizontal: 'right', vertical: 'middle' };
  } else if (def.tipe === 'tanggal') {
    cell.numFmt = FORMAT_TANGGAL;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  } else if (def.tipe === 'tanggalWaktu') {
    cell.numFmt = FORMAT_TANGGAL_WAKTU;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  } else if (def.tipe === 'no' || def.tipe === 'tengah') {
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  } else {
    cell.alignment = { horizontal: 'left', vertical: 'middle' };
  }
}

function gayaBarisData(row, definisiKolom, indeksBaris) {
  row.height = 20;
  const pakaiZebra = indeksBaris % 2 === 1;
  for (let c = 1; c <= definisiKolom.length; c += 1) {
    const cell = row.getCell(c);
    const def = definisiKolom[c - 1];
    cell.font = { name: FONT_UTAMA, size: 10 };
    cell.border = BORDER_TIPIS;
    if (pakaiZebra) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: WARNA_ZEBRA },
      };
    }
    terapkanFormatSel(cell, def);
  }
}

function gayaBarisTotal(sheet, row, definisiKolom, akhir = false, gabungSampaiCol = 4) {
  row.height = 22;
  const warnaIsi = akhir ? WARNA_TOTAL_AKHIR : WARNA_TOTAL;
  const border = akhir ? BORDER_TOTAL : BORDER_TIPIS;
  if (gabungSampaiCol > 1) {
    sheet.mergeCells(row.number, 1, row.number, gabungSampaiCol);
  }
  for (let c = 1; c <= definisiKolom.length; c += 1) {
    const cell = row.getCell(c);
    const def = definisiKolom[c - 1];
    cell.font = { name: FONT_UTAMA, bold: true, size: 10, color: { argb: WARNA_NAVY } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: warnaIsi },
    };
    cell.border = border;
    if (c === 1) {
      cell.alignment = { horizontal: 'left', vertical: 'middle' };
    } else if (c > gabungSampaiCol && cell.value !== '' && cell.value !== null && cell.value !== undefined) {
      terapkanFormatSel(cell, def);
    }
  }
}

// Menyesuaikan lebar kolom berdasarkan panjang isi aktual agar tidak terpotong di Excel/LibreOffice
function sesuaikanLebarKolom(sheet, definisiKolom, dataBaris) {
  for (let c = 0; c < definisiKolom.length; c += 1) {
    const def = definisiKolom[c];
    let maks = Math.max(def.minWidth || 10, String(def.header).length + 4);
    for (const item of dataBaris) {
      let teks = '';
      if (def.tipe === 'no') {
        teks = String(dataBaris.length);
      } else if (def.tipe === 'tanggal') {
        teks = 'dd/mm/yyyy';
      } else if (def.tipe === 'tanggalWaktu') {
        teks = 'dd/mm/yyyy hh:mm';
      } else if (def.tipe === 'rupiah') {
        teks = `Rp ${Number(item[def.key] || 0).toLocaleString('id-ID')}`;
      } else if (def.tipe === 'angka') {
        teks = Number(item[def.key] || 0).toLocaleString('id-ID');
      } else {
        teks = String(item[def.key] ?? '');
      }
      if (teks.length + 3 > maks) {
        maks = teks.length + 3;
      }
    }
    const batasAtas = def.maxWidth || 38;
    sheet.getColumn(c + 1).width = Math.min(Math.max(maks, def.width || 12), batasAtas);
  }
}

function aturHalamanCetak(sheet, orientasi, jumlahKolom) {
  const barisTerakhir = Math.max(sheet.rowCount, 8);
  const kolomTerakhir = hurufKolom(jumlahKolom);
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: orientasi,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: false,
    margins: {
      left: 0.4,
      right: 0.4,
      top: 0.6,
      bottom: 0.6,
      header: 0.3,
      footer: 0.3,
    },
    printArea: `A1:${kolomTerakhir}${barisTerakhir}`,
  };
  sheet.headerFooter = {
    oddHeader: `&L&B${teksAman('KasirKu')}&R&D`,
    oddFooter: '&LLaporan Operasional & Keuangan KasirKu&RHalaman &P dari &N',
  };
}

function buatSheetRingkasan(workbook, laporan, namaPembuat, waktuDibuat) {
  const namaSheet = NAMA_SHEET_JENIS[laporan.jenis]?.ringkasan || 'Ringkasan';
  const sheet = workbook.addWorksheet(namaSheet);
  sheet.getColumn(1).width = 34;
  sheet.getColumn(2).width = 36;

  tulisIdentitasLaporan(sheet, laporan, namaPembuat, waktuDibuat);

  const headerRow = sheet.addRow(['Indikator Ringkasan', 'Nilai']);
  gayaHeaderRow(headerRow, 2);
  sheet.views = [{ state: 'frozen', ySplit: 7 }];

  const r = laporan.ringkasan;
  let daftarRingkasan = [];

  if (laporan.jenis === 'barang-masuk') {
    daftarRingkasan = [
      ['Jumlah Transaksi Barang Masuk', r.jumlahCatatan, 'angka'],
      ['Total Unit Barang Masuk', r.totalUnit, 'angka'],
      ['Total Nilai Pembelian', r.totalNilai, 'rupiah'],
    ];
  } else if (laporan.jenis === 'barang-keluar') {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Jumlah Jenis Produk Terjual', r.jumlahJenisProduk ?? 0, 'angka'],
      ['Total Unit Barang Keluar', r.totalUnit, 'angka'],
      ['Total Nilai Penjualan', r.penjualanKotor, 'rupiah'],
    ];
  } else if (laporan.jenis === 'omset') {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Total Produk Terjual', laporan.totalProdukTerjual ?? 0, 'angka'],
      ['Penjualan Kotor (Sebelum Diskon)', r.penjualanKotor, 'rupiah'],
      ['Total Diskon Transaksi', r.totalDiskon, 'rupiah'],
      ['Total Omzet Bersih', r.omsetBersih, 'rupiah'],
      ['Rata-rata Nilai Transaksi', r.rataRataTransaksi, 'rupiah'],
    ];
  } else {
    daftarRingkasan = [
      ['Jumlah Transaksi', r.jumlahTransaksi, 'angka'],
      ['Total Penjualan (Omzet Bersih)', r.omsetBersih, 'rupiah'],
      ['Total Modal (HPP)', r.hpp, 'rupiah'],
      ['Total Keuntungan', r.keuntungan, 'rupiah'],
      ['Persentase Keuntungan (Margin)', Number(((r.marginPersen || 0) / 100).toFixed(4)), 'persen'],
    ];
  }

  for (let i = 0; i < daftarRingkasan.length; i += 1) {
    const [label, nilai, tipe] = daftarRingkasan[i];
    const row = sheet.addRow([label, Number(nilai || 0)]);
    row.height = 22;
    const pakaiZebra = i % 2 === 1;

    for (let c = 1; c <= 2; c += 1) {
      const cell = row.getCell(c);
      cell.border = BORDER_TIPIS;
      if (pakaiZebra) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: WARNA_ZEBRA },
        };
      }
    }

    row.getCell(1).font = { name: FONT_UTAMA, bold: true, size: 10, color: { argb: WARNA_NAVY } };
    row.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };

    const selNilai = row.getCell(2);
    selNilai.font = { name: FONT_UTAMA, bold: true, size: 10, color: { argb: WARNA_NAVY } };
    selNilai.alignment = { horizontal: 'right', vertical: 'middle' };
    if (tipe === 'rupiah') {
      selNilai.numFmt = FORMAT_RUPIAH;
    } else if (tipe === 'persen') {
      selNilai.numFmt = FORMAT_PERSEN;
    } else {
      selNilai.numFmt = FORMAT_ANGKA;
    }
  }

  // Catatan metodologi singkat untuk transparansi perhitungan
  if (laporan.jenis === 'omset' || laporan.jenis === 'keuntungan') {
    sheet.addRow([]);
    const catatan =
      laporan.jenis === 'omset'
        ? 'Catatan: Diskon diterapkan pada tingkat transaksi. Total Omzet Bersih = Penjualan Kotor - Total Diskon Transaksi.'
        : 'Catatan: Harga Modal Satuan menggunakan snapshot harga beli yang tersimpan saat transaksi berlangsung (transaksi_item.harga_beli). Diskon diperhitungkan pada total akhir.';
    const rowCat = sheet.addRow([catatan]);
    rowCat.getCell(1).font = { name: FONT_UTAMA, italic: true, size: 9, color: { argb: WARNA_MUTED } };
  }

  aturHalamanCetak(sheet, 'portrait', 2);
  return sheet;
}

function buatSheetDetail(workbook, laporan, namaPembuat, waktuDibuat, konfigurasi) {
  const { namaSheet, definisiKolom, dataBaris, barisRekonsiliasi } = konfigurasi;
  const sheet = workbook.addWorksheet(namaSheet);

  tulisIdentitasLaporan(sheet, laporan, namaPembuat, waktuDibuat, true);

  // Baris 7: Header tabel detail
  const headerRow = sheet.addRow(definisiKolom.map((k) => k.header));
  gayaHeaderRow(headerRow, definisiKolom.length);

  // Freeze panes di bawah baris header tabel (baris 7) & AutoFilter pada header tabel
  sheet.views = [{ state: 'frozen', ySplit: 7 }];
  sheet.autoFilter = {
    from: { row: 7, column: 1 },
    to: { row: 7, column: definisiKolom.length },
  };

  if (dataBaris.length === 0) {
    const kosongRow = sheet.addRow(['Tidak ada data pada periode ini.']);
    kosongRow.height = 22;
    kosongRow.getCell(1).font = {
      name: FONT_UTAMA,
      italic: true,
      size: 10,
      color: { argb: WARNA_MUTED },
    };
    kosongRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.mergeCells(8, 1, 8, definisiKolom.length);
    sesuaikanLebarKolom(sheet, definisiKolom, []);
    aturHalamanCetak(sheet, 'landscape', definisiKolom.length);
    return sheet;
  }

  const barisDataMulai = 8;
  for (let i = 0; i < dataBaris.length; i += 1) {
    const item = dataBaris[i];
    const nilaiBaris = definisiKolom.map((def) => {
      if (def.tipe === 'no') return i + 1;
      if (def.tipe === 'tanggal') return ymdKeExcelDate(item[def.key]);
      if (def.tipe === 'tanggalWaktu') {
        return ymdJamKeExcelDateTime(item.tanggal, item.jam);
      }
      if (def.tipe === 'rupiah' || def.tipe === 'angka') {
        return Number(item[def.key] || 0);
      }
      if (def.tipe === 'persen') {
        return Number(item[def.key] || 0) / 100;
      }
      const val = item[def.key];
      if (def.defaultKosong && (val === null || val === undefined || val === '')) {
        return def.defaultKosong;
      }
      return teksAman(val);
    });
    const row = sheet.addRow(nilaiBaris);
    gayaBarisData(row, definisiKolom, i);
  }

  const barisDataAkhir = barisDataMulai + dataBaris.length - 1;

  // Baris TOTAL standar (atau baris pertama rekonsiliasi)
  const labelTotalPertama = barisRekonsiliasi ? barisRekonsiliasi.labelAwal : 'TOTAL';
  const kolomPertamaDijumlah = definisiKolom.findIndex((d) => d.jumlahkan);
  const gabungSampaiCol = kolomPertamaDijumlah > 1 ? kolomPertamaDijumlah : 1;

  const nilaiTotal = definisiKolom.map((def, idx) => {
    if (idx === 0) return labelTotalPertama;
    if (def.jumlahkan) {
      const col = hurufKolom(idx + 1);
      const hasil = dataBaris.reduce((acc, r) => acc + Number(r[def.key] || 0), 0);
      return {
        formula: `SUM(${col}${barisDataMulai}:${col}${barisDataAkhir})`,
        result: hasil,
      };
    }
    return null;
  });

  const totalRow = sheet.addRow(nilaiTotal);
  const barisTotalPertamaIdx = totalRow.number;
  gayaBarisTotal(sheet, totalRow, definisiKolom, !barisRekonsiliasi, gabungSampaiCol);

  // Rekonsiliasi diskon tingkat transaksi (untuk Detail Omzet dan Detail Keuntungan)
  if (barisRekonsiliasi) {
    barisRekonsiliasi.tulisBarisTambahan({
      sheet,
      definisiKolom,
      barisTotalPertamaIdx,
      gabungSampaiCol,
    });
  }

  sesuaikanLebarKolom(sheet, definisiKolom, dataBaris);
  aturHalamanCetak(sheet, 'landscape', definisiKolom.length);
  return sheet;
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
 * Menghasilkan buffer berkas Excel (.xlsx) profesional berisi 2 worksheet:
 * 1) Ringkasan <Jenis>
 * 2) Detail <Jenis> (rincian item/transaksi lengkap)
 */
export async function buatBufferExcelLaporan(laporan, namaPembuat) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = teksAman(namaPembuat || 'KasirKu');
  workbook.created = new Date();

  const waktuDibuat = formatWaktuWibLengkap();

  buatSheetRingkasan(workbook, laporan, namaPembuat, waktuDibuat);

  if (laporan.jenis === 'barang-masuk') {
    buatSheetDetail(workbook, laporan, namaPembuat, waktuDibuat, {
      namaSheet: NAMA_SHEET_JENIS['barang-masuk'].detail,
      definisiKolom: [
        { header: 'No', key: 'no', width: 7, minWidth: 6, maxWidth: 8, tipe: 'no' },
        { header: 'Tanggal', key: 'tanggal', width: 14, tipe: 'tanggal' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Barcode', key: 'barcode', width: 18, tipe: 'teks', defaultKosong: '-' },
        { header: 'Qty Masuk', key: 'jumlah', width: 13, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Beli Satuan', key: 'hargaBeli', width: 19, tipe: 'rupiah' },
        { header: 'Total Pembelian', key: 'totalNilai', width: 19, tipe: 'rupiah', jumlahkan: true },
        { header: 'Catatan', key: 'catatan', width: 28, tipe: 'teks', defaultKosong: '-' },
        { header: 'Dicatat Oleh', key: 'pencatat', width: 20, tipe: 'teks' },
      ],
      dataBaris: laporan.baris,
    });
  } else if (laporan.jenis === 'barang-keluar') {
    buatSheetDetail(workbook, laporan, namaPembuat, waktuDibuat, {
      namaSheet: NAMA_SHEET_JENIS['barang-keluar'].detail,
      definisiKolom: [
        { header: 'No', key: 'no', width: 7, minWidth: 6, maxWidth: 8, tipe: 'no' },
        { header: 'Tanggal', key: 'tanggal', width: 18, tipe: 'tanggalWaktu' },
        { header: 'No. Transaksi', key: 'nomor', width: 15, tipe: 'tengah' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Barcode', key: 'barcode', width: 18, tipe: 'teks', defaultKosong: '-' },
        { header: 'Qty Keluar', key: 'jumlah', width: 13, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Jual Satuan', key: 'hargaSatuan', width: 19, tipe: 'rupiah' },
        { header: 'Subtotal', key: 'subtotal', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Kasir', key: 'kasir', width: 20, tipe: 'teks' },
      ],
      dataBaris: laporan.baris,
    });
  } else if (laporan.jenis === 'omset') {
    const r = laporan.ringkasan;
    buatSheetDetail(workbook, laporan, namaPembuat, waktuDibuat, {
      namaSheet: NAMA_SHEET_JENIS.omset.detail,
      definisiKolom: [
        { header: 'No', key: 'no', width: 7, minWidth: 6, maxWidth: 8, tipe: 'no' },
        { header: 'Tanggal', key: 'tanggal', width: 18, tipe: 'tanggalWaktu' },
        { header: 'No. Transaksi', key: 'nomor', width: 15, tipe: 'tengah' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Qty', key: 'jumlah', width: 10, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Jual Satuan', key: 'hargaSatuan', width: 19, tipe: 'rupiah' },
        { header: 'Subtotal', key: 'subtotal', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Kasir', key: 'kasir', width: 20, tipe: 'teks' },
      ],
      dataBaris: laporan.detailItem || [],
      barisRekonsiliasi: {
        labelAwal: 'TOTAL PENJUALAN KOTOR',
        tulisBarisTambahan({ sheet, definisiKolom, barisTotalPertamaIdx, gabungSampaiCol }) {
          const rowDiskon = sheet.addRow([
            'TOTAL DISKON TRANSAKSI',
            null,
            null,
            null,
            null,
            null,
            -Number(r.totalDiskon || 0),
            null,
          ]);
          gayaBarisTotal(sheet, rowDiskon, definisiKolom, false, gabungSampaiCol);

          const rowBersih = sheet.addRow([
            'TOTAL OMZET BERSIH',
            null,
            null,
            null,
            { formula: `E${barisTotalPertamaIdx}`, result: Number(laporan.totalProdukTerjual || 0) },
            null,
            {
              formula: `G${barisTotalPertamaIdx}+G${rowDiskon.number}`,
              result: Number(r.omsetBersih || 0),
            },
            null,
          ]);
          gayaBarisTotal(sheet, rowBersih, definisiKolom, true, gabungSampaiCol);
        },
      },
    });
  } else {
    const r = laporan.ringkasan;
    const totalDiskon = Number(laporan.totalDiskon || 0);
    buatSheetDetail(workbook, laporan, namaPembuat, waktuDibuat, {
      namaSheet: NAMA_SHEET_JENIS.keuntungan.detail,
      definisiKolom: [
        { header: 'No', key: 'no', width: 7, minWidth: 6, maxWidth: 8, tipe: 'no' },
        { header: 'Tanggal', key: 'tanggal', width: 18, tipe: 'tanggalWaktu' },
        { header: 'No. Transaksi', key: 'nomor', width: 15, tipe: 'tengah' },
        { header: 'Nama Barang', key: 'nama', width: 26, tipe: 'teks' },
        { header: 'Qty', key: 'jumlah', width: 10, tipe: 'angka', jumlahkan: true },
        { header: 'Harga Jual Satuan', key: 'hargaSatuan', width: 19, tipe: 'rupiah' },
        { header: 'Harga Modal Satuan', key: 'hargaBeli', width: 20, tipe: 'rupiah' },
        { header: 'Total Penjualan', key: 'totalPenjualan', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Total Modal', key: 'totalModal', width: 18, tipe: 'rupiah', jumlahkan: true },
        { header: 'Keuntungan', key: 'keuntungan', width: 18, tipe: 'rupiah', jumlahkan: true },
      ],
      dataBaris: laporan.detailItem || [],
      barisRekonsiliasi: {
        labelAwal: 'TOTAL (SEBELUM DISKON)',
        tulisBarisTambahan({ sheet, definisiKolom, barisTotalPertamaIdx, gabungSampaiCol }) {
          const rowDiskon = sheet.addRow([
            'TOTAL DISKON TRANSAKSI',
            null,
            null,
            null,
            null,
            null,
            null,
            -totalDiskon,
            null,
            -totalDiskon,
          ]);
          gayaBarisTotal(sheet, rowDiskon, definisiKolom, false, gabungSampaiCol);

          const rowBersih = sheet.addRow([
            'TOTAL KEUNTUNGAN BERSIH',
            null,
            null,
            null,
            {
              formula: `E${barisTotalPertamaIdx}`,
              result: (laporan.detailItem || []).reduce((acc, it) => acc + Number(it.jumlah || 0), 0),
            },
            null,
            null,
            {
              formula: `H${barisTotalPertamaIdx}+H${rowDiskon.number}`,
              result: Number(r.omsetBersih || 0),
            },
            {
              formula: `I${barisTotalPertamaIdx}`,
              result: Number(r.hpp || 0),
            },
            {
              formula: `J${barisTotalPertamaIdx}+J${rowDiskon.number}`,
              result: Number(r.keuntungan || 0),
            },
          ]);
          gayaBarisTotal(sheet, rowBersih, definisiKolom, true, gabungSampaiCol);
        },
      },
    });
  }

  return workbook.xlsx.writeBuffer();
}

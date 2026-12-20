import { AppError } from '../middleware/errorHandler.js';
import {
  daftarTanggalDalamRentang,
  hitungRentangPeriode,
  isoUtcKeJamWib,
  isoUtcKeTanggalWib,
  rentangWibEksklusifKeUtc,
  validFormatBulan,
  validFormatTanggal,
} from '../utils/waktu.js';

const JENIS_VALID = new Set([
  'barang-masuk',
  'barang-keluar',
  'omset',
  'keuntungan',
]);

function bulatkanMargin(keuntungan, omsetBersih) {
  if (!omsetBersih) {
    return 0;
  }
  return Math.round((keuntungan / omsetBersih) * 1000) / 10;
}

/**
 * Validasi parameter query laporan (jenis, periode, tanggal / bulan).
 */
export function validasiQueryLaporan(jenis, query = {}) {
  if (!JENIS_VALID.has(jenis)) {
    throw new AppError(400, 'Jenis laporan tidak dikenal.');
  }

  const periode = String(query.periode ?? '').trim();
  if (periode !== 'mingguan' && periode !== 'bulanan') {
    throw new AppError(400, 'Periode harus mingguan atau bulanan.');
  }

  if (periode === 'mingguan') {
    const tanggal = String(query.tanggal ?? '').trim();
    if (!validFormatTanggal(tanggal)) {
      throw new AppError(400, 'Tanggal tidak valid.');
    }
    return { jenis, periode, tanggal, bulan: null };
  }

  const bulan = String(query.bulan ?? '').trim();
  if (!validFormatBulan(bulan)) {
    throw new AppError(400, 'Bulan tidak valid.');
  }
  return { jenis, periode, tanggal: null, bulan };
}

/**
 * Service logika bisnis laporan mingguan dan bulanan (Barang Masuk, Barang Keluar, Omset, Keuntungan).
 * Seluruh batas periode dan pengelompokan harian dihitung menurut WIB (UTC+7).
 */
export function buatLaporanService({ laporanRepo }) {
  function buatLaporanBarangMasuk(rentang) {
    const rows = laporanRepo.ambilBarangMasuk(rentang.dari, rentang.sampai);

    let totalUnit = 0;
    let totalNilai = 0;
    const petaBarang = new Map();

    const baris = rows.map((row) => {
      const nilai = row.jumlah * row.harga_beli;
      totalUnit += row.jumlah;
      totalNilai += nilai;

      if (!petaBarang.has(row.kode)) {
        petaBarang.set(row.kode, {
          kode: row.kode,
          nama: row.nama,
          totalJumlah: 0,
          totalNilai: 0,
        });
      }
      const entri = petaBarang.get(row.kode);
      entri.totalJumlah += row.jumlah;
      entri.totalNilai += nilai;

      return {
        tanggal: row.tanggal,
        kode: row.kode,
        nama: row.nama,
        barcode: row.barcode || '',
        jumlah: row.jumlah,
        hargaBeli: row.harga_beli,
        totalNilai: nilai,
        catatan: row.catatan || '',
        pencatat: row.pencatat,
      };
    });

    const rekap = Array.from(petaBarang.values())
      .map((item) => ({
        kode: item.kode,
        nama: item.nama,
        totalJumlah: item.totalJumlah,
        totalNilai: item.totalNilai,
        rataHargaBeli:
          item.totalJumlah > 0
            ? Math.round(item.totalNilai / item.totalJumlah)
            : 0,
      }))
      .sort((a, b) => b.totalNilai - a.totalNilai || a.kode.localeCompare(b.kode));

    return {
      ringkasan: {
        jumlahCatatan: baris.length,
        totalUnit,
        totalNilai,
      },
      rekap,
      baris,
    };
  }

  function buatLaporanBarangKeluar(rentang) {
    const { dariUtc, sampaiEksklusifUtc } = rentangWibEksklusifKeUtc(
      rentang.dari,
      rentang.sampai
    );
    const rows = laporanRepo.ambilBarangKeluar(dariUtc, sampaiEksklusifUtc);

    const nomorUnik = new Set();
    let totalUnit = 0;
    let penjualanKotor = 0;
    const petaBarang = new Map();

    const baris = rows.map((row) => {
      nomorUnik.add(row.nomor);
      totalUnit += row.jumlah;
      penjualanKotor += row.subtotal;

      if (!petaBarang.has(row.kode)) {
        petaBarang.set(row.kode, {
          kode: row.kode,
          nama: row.nama,
          totalJumlah: 0,
          totalPenjualan: 0,
        });
      }
      const entri = petaBarang.get(row.kode);
      entri.totalJumlah += row.jumlah;
      entri.totalPenjualan += row.subtotal;

      return {
        tanggal: isoUtcKeTanggalWib(row.tanggal),
        jam: isoUtcKeJamWib(row.tanggal),
        nomor: row.nomor,
        kode: row.kode,
        nama: row.nama,
        barcode: row.barcode || '',
        jumlah: row.jumlah,
        hargaSatuan: row.harga_satuan,
        subtotal: row.subtotal,
        kasir: row.kasir,
      };
    });

    const rekap = Array.from(petaBarang.values()).sort(
      (a, b) => b.totalJumlah - a.totalJumlah || a.kode.localeCompare(b.kode)
    );

    return {
      ringkasan: {
        jumlahTransaksi: nomorUnik.size,
        jumlahJenisProduk: petaBarang.size,
        totalUnit,
        penjualanKotor,
      },
      rekap,
      baris,
    };
  }

  function buatLaporanOmset(rentang) {
    const { dariUtc, sampaiEksklusifUtc } = rentangWibEksklusifKeUtc(
      rentang.dari,
      rentang.sampai
    );
    const rows = laporanRepo.ambilTransaksiDenganHpp(
      dariUtc,
      sampaiEksklusifUtc
    );
    const itemRows = laporanRepo.ambilBarangKeluar(dariUtc, sampaiEksklusifUtc);

    const semuaTanggal = daftarTanggalDalamRentang(rentang.dari, rentang.sampai);
    const petaHarian = new Map(
      semuaTanggal.map((tgl) => [
        tgl,
        {
          tanggal: tgl,
          jumlahTransaksi: 0,
          penjualanKotor: 0,
          totalDiskon: 0,
          omsetBersih: 0,
        },
      ])
    );

    let penjualanKotor = 0;
    let totalDiskon = 0;
    let omsetBersih = 0;

    const baris = rows.map((row) => {
      const tanggalWib = isoUtcKeTanggalWib(row.tanggal);
      const jamWib = isoUtcKeJamWib(row.tanggal);

      penjualanKotor += row.penjualan_kotor;
      totalDiskon += row.nilai_diskon;
      omsetBersih += row.omset_bersih;

      const harian = petaHarian.get(tanggalWib);
      if (harian) {
        harian.jumlahTransaksi += 1;
        harian.penjualanKotor += row.penjualan_kotor;
        harian.totalDiskon += row.nilai_diskon;
        harian.omsetBersih += row.omset_bersih;
      }

      return {
        tanggal: tanggalWib,
        jam: jamWib,
        nomor: row.nomor,
        kasir: row.kasir,
        penjualanKotor: row.penjualan_kotor,
        persenDiskon: row.persen_diskon,
        nilaiDiskon: row.nilai_diskon,
        omsetBersih: row.omset_bersih,
      };
    });

    // Rincian tingkat produk per transaksi untuk lembar Detail Omzet di Excel
    let totalProdukTerjual = 0;
    const detailItem = itemRows.map((item) => {
      totalProdukTerjual += item.jumlah;
      return {
        tanggal: isoUtcKeTanggalWib(item.tanggal),
        jam: isoUtcKeJamWib(item.tanggal),
        nomor: item.nomor,
        kode: item.kode,
        nama: item.nama,
        jumlah: item.jumlah,
        hargaSatuan: item.harga_satuan,
        subtotal: item.subtotal,
        kasir: item.kasir,
      };
    });

    const jumlahTransaksi = baris.length;
    const rataRataTransaksi =
      jumlahTransaksi > 0 ? Math.round(omsetBersih / jumlahTransaksi) : 0;

    return {
      ringkasan: {
        jumlahTransaksi,
        penjualanKotor,
        totalDiskon,
        omsetBersih,
        rataRataTransaksi,
      },
      totalProdukTerjual,
      rekap: Array.from(petaHarian.values()),
      baris,
      detailItem,
    };
  }

  function buatLaporanKeuntungan(rentang) {
    const { dariUtc, sampaiEksklusifUtc } = rentangWibEksklusifKeUtc(
      rentang.dari,
      rentang.sampai
    );
    const rows = laporanRepo.ambilTransaksiDenganHpp(
      dariUtc,
      sampaiEksklusifUtc
    );
    const itemRows = laporanRepo.ambilBarangKeluar(dariUtc, sampaiEksklusifUtc);

    const semuaTanggal = daftarTanggalDalamRentang(rentang.dari, rentang.sampai);
    const petaHarian = new Map(
      semuaTanggal.map((tgl) => [
        tgl,
        {
          tanggal: tgl,
          jumlahTransaksi: 0,
          omsetBersih: 0,
          hpp: 0,
          keuntungan: 0,
          marginPersen: 0,
        },
      ])
    );

    let totalOmset = 0;
    let totalHpp = 0;
    let totalDiskon = 0;

    const baris = rows.map((row) => {
      const tanggalWib = isoUtcKeTanggalWib(row.tanggal);
      const jamWib = isoUtcKeJamWib(row.tanggal);
      const untung = row.omset_bersih - row.hpp;

      totalOmset += row.omset_bersih;
      totalHpp += row.hpp;
      totalDiskon += row.nilai_diskon;

      const harian = petaHarian.get(tanggalWib);
      if (harian) {
        harian.jumlahTransaksi += 1;
        harian.omsetBersih += row.omset_bersih;
        harian.hpp += row.hpp;
        harian.keuntungan += untung;
      }

      return {
        tanggal: tanggalWib,
        jam: jamWib,
        nomor: row.nomor,
        omsetBersih: row.omset_bersih,
        hpp: row.hpp,
        keuntungan: untung,
      };
    });

    // Rincian tingkat produk memakai snapshot harga_beli pada transaksi_item (bukan harga beli terbaru)
    const detailItem = itemRows.map((item) => {
      const totalPenjualan = item.subtotal;
      const totalModal = item.jumlah * item.harga_beli;
      return {
        tanggal: isoUtcKeTanggalWib(item.tanggal),
        jam: isoUtcKeJamWib(item.tanggal),
        nomor: item.nomor,
        kode: item.kode,
        nama: item.nama,
        jumlah: item.jumlah,
        hargaSatuan: item.harga_satuan,
        hargaBeli: item.harga_beli,
        totalPenjualan,
        totalModal,
        keuntungan: totalPenjualan - totalModal,
      };
    });

    const rekap = Array.from(petaHarian.values()).map((h) => ({
      ...h,
      marginPersen: bulatkanMargin(h.keuntungan, h.omsetBersih),
    }));

    const totalKeuntungan = totalOmset - totalHpp;

    return {
      ringkasan: {
        jumlahTransaksi: baris.length,
        omsetBersih: totalOmset,
        hpp: totalHpp,
        keuntungan: totalKeuntungan,
        marginPersen: bulatkanMargin(totalKeuntungan, totalOmset),
      },
      totalDiskon,
      rekap,
      baris,
      detailItem,
    };
  }

  function ambilLaporan(jenis, query) {
    const valid = validasiQueryLaporan(jenis, query);
    const rentang = hitungRentangPeriode(valid);

    let isi;
    if (jenis === 'barang-masuk') {
      isi = buatLaporanBarangMasuk(rentang);
    } else if (jenis === 'barang-keluar') {
      isi = buatLaporanBarangKeluar(rentang);
    } else if (jenis === 'omset') {
      isi = buatLaporanOmset(rentang);
    } else {
      isi = buatLaporanKeuntungan(rentang);
    }

    return {
      jenis: valid.jenis,
      periode: valid.periode,
      dari: rentang.dari,
      sampai: rentang.sampai,
      label: rentang.label,
      ...isi,
    };
  }

  return {
    ambilLaporan,
  };
}

import { AppError } from '../middleware/errorHandler.js';
import { formatRupiah } from '../utils/format.js';
import {
  hitungDiskon,
  hitungKembalian,
  hitungPersenDiskon,
  hitungTotal,
  hitungTotalBayar,
} from '../utils/hitung.js';
import { batasAkhirWibKeUtc, batasAwalWibKeUtc } from '../utils/waktu.js';
import { adalahBilanganBulat, validasiFilterTanggal } from './validasi.js';

function bentukItemRespon(row, adalahAdmin) {
  const dasar = {
    kode: row.kode,
    nama: row.nama,
    hargaSatuan: row.harga_satuan,
    jumlah: row.jumlah,
    subtotal: row.subtotal,
  };
  if (adalahAdmin) {
    return { ...dasar, hargaBeli: row.harga_beli };
  }
  return dasar;
}

function bentukTransaksiRespon(header, itemRows, adalahAdmin) {
  return {
    nomor: header.nomor,
    tanggal: header.tanggal,
    kasir: header.kasir,
    items: itemRows.map((row) => bentukItemRespon(row, adalahAdmin)),
    total: header.total,
    persenDiskon: header.persen_diskon,
    nilaiDiskon: header.nilai_diskon,
    totalBayar: header.total_bayar,
    uangDibayar: header.uang_dibayar,
    kembalian: header.kembalian,
  };
}

/**
 * Service logika bisnis transaksi penjualan.
 * Seluruh harga diambil dari database dan seluruh proses simpan + kurangi stok berjalan atomik.
 */
export function buatTransaksiService({ barangRepo, transaksiRepo }) {
  function buatTransaksi({ items, uangDibayar }, pengguna, opsiInternal = {}) {
    const adalahAdmin = pengguna.peran === 'admin';

    return transaksiRepo.jalankanAtomik(() => {
      // 1. Validasi keranjang tidak kosong
      if (!Array.isArray(items) || items.length === 0) {
        throw new AppError(400, 'Keranjang masih kosong.');
      }

      // 2. Validasi jumlah bulat >= 1 dan tidak ada kode ganda di keranjang
      const kodeTerlihat = new Set();
      const daftarInput = [];
      for (let i = 0; i < items.length; i += 1) {
        const entry = items[i];
        const kode = typeof entry?.kode === 'string' ? entry.kode.trim() : '';
        if (!kode || !adalahBilanganBulat(entry?.jumlah) || Number(entry.jumlah) < 1) {
          throw new AppError(400, 'Data keranjang tidak valid.');
        }
        if (kodeTerlihat.has(kode)) {
          throw new AppError(400, 'Data keranjang tidak valid.');
        }
        kodeTerlihat.add(kode);
        daftarInput.push({ kode, jumlah: Number(entry.jumlah) });
      }

      // 3. Ambil data barang aktif dari database (abaikan harga dari klien)
      const daftarItemDb = [];
      for (let i = 0; i < daftarInput.length; i += 1) {
        const { kode, jumlah } = daftarInput[i];
        const barang = barangRepo.cariAktifByKode(kode);
        if (!barang) {
          throw new AppError(404, `Barang ${kode} tidak ditemukan.`);
        }
        daftarItemDb.push({ barang, jumlah });
      }

      // 4. Validasi nominal uang dibayar bulat > 0
      if (!adalahBilanganBulat(uangDibayar) || Number(uangDibayar) <= 0) {
        throw new AppError(400, 'Masukkan nominal uang yang valid.');
      }
      const nominalUang = Number(uangDibayar);

      // 5. Validasi kecukupan stok untuk setiap item
      for (let i = 0; i < daftarItemDb.length; i += 1) {
        const { barang, jumlah } = daftarItemDb[i];
        if (barang.stok < jumlah) {
          throw new AppError(
            409,
            `Stok ${barang.nama} tidak cukup. Tersedia: ${barang.stok}.`
          );
        }
      }

      // 6. Susun item dengan salinan harga jual & harga beli saat transaksi, lalu hitung memakai utils/hitung.js
      const itemsSiap = daftarItemDb.map(({ barang, jumlah }) => {
        const itemDasar = {
          kode: barang.kode,
          nama: barang.nama,
          hargaSatuan: barang.harga_jual,
          hargaBeli: barang.harga_beli,
          jumlah,
        };
        return {
          ...itemDasar,
          subtotal: hitungTotal([itemDasar]),
        };
      });

      const total = hitungTotal(itemsSiap);
      const persenDiskon = hitungPersenDiskon(total);
      const nilaiDiskon = hitungDiskon(total);
      const totalBayar = hitungTotalBayar(total);
      const kembalian = hitungKembalian(nominalUang, totalBayar);

      // 7. Validasi uang dibayar mencukupi total bayar
      if (nominalUang < totalBayar) {
        const kurang = totalBayar - nominalUang;
        throw new AppError(400, `Uang kurang ${formatRupiah(kurang)}.`);
      }

      // 8. Buat nomor berurutan, simpan header + item, dan kurangi stok secara atomik
      const nomor = transaksiRepo.buatNomorBerikutnya();
      const tanggal = opsiInternal.tanggalOverride || new Date().toISOString();

      transaksiRepo.simpanHeader({
        nomor,
        tanggal,
        penggunaId: pengguna.id,
        total,
        persenDiskon,
        nilaiDiskon,
        totalBayar,
        uangDibayar: nominalUang,
        kembalian,
      });

      for (let i = 0; i < itemsSiap.length; i += 1) {
        const item = itemsSiap[i];
        transaksiRepo.simpanItem(nomor, item);
        const hasilStok = barangRepo.kurangiStok(item.kode, item.jumlah);
        if (hasilStok.changes !== 1) {
          throw new AppError(409, `Stok ${item.nama} tidak cukup.`);
        }
      }

      return {
        nomor,
        tanggal,
        kasir: pengguna.nama,
        items: itemsSiap.map((item) => {
          const dasar = {
            kode: item.kode,
            nama: item.nama,
            hargaSatuan: item.hargaSatuan,
            jumlah: item.jumlah,
            subtotal: item.subtotal,
          };
          return adalahAdmin ? { ...dasar, hargaBeli: item.hargaBeli } : dasar;
        }),
        total,
        persenDiskon,
        nilaiDiskon,
        totalBayar,
        uangDibayar: nominalUang,
        kembalian,
      };
    });
  }

  function daftarTransaksi({ dari, sampai, q }, adalahAdmin) {
    const rentang = validasiFilterTanggal(dari, sampai);
    const dariUtc = rentang.dari ? batasAwalWibKeUtc(rentang.dari) : null;
    const sampaiUtc = rentang.sampai ? batasAkhirWibKeUtc(rentang.sampai) : null;

    const headers = transaksiRepo.daftar({
      dariUtc,
      sampaiUtc,
      q: q ? String(q) : null,
    });

    return headers.map((header) => {
      const items = transaksiRepo.ambilItemsByNomor(header.nomor);
      return bentukTransaksiRespon(header, items, adalahAdmin);
    });
  }

  function detailTransaksi(nomor, adalahAdmin) {
    const header = transaksiRepo.cariByNomor(nomor);
    if (!header) {
      throw new AppError(404, 'Struk tidak ditemukan.');
    }
    const items = transaksiRepo.ambilItemsByNomor(header.nomor);
    return bentukTransaksiRespon(header, items, adalahAdmin);
  }

  return {
    buatTransaksi,
    daftarTransaksi,
    detailTransaksi,
  };
}

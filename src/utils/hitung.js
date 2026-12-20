/**
 * Menghitung total belanja dari daftar item keranjang.
 * Mendukung properti `hargaSatuan` (dari keranjang) maupun `harga`.
 */
export function hitungTotal(items = []) {
  let total = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const harga = item.hargaSatuan !== undefined ? item.hargaSatuan : item.harga;
    total += Number(harga || 0) * Number(item.jumlah || 0);
  }
  return total;
}

/**
 * Menentukan persentase diskon bertingkat berdasarkan total belanja:
 * - >= 250.000 : 10%
 * - >= 100.000 : 5%
 * - >= 50.000  : 3%
 * - lainnya    : 0%
 */
export function hitungPersenDiskon(total) {
  if (total >= 250000) {
    return 10;
  } else if (total >= 100000) {
    return 5;
  } else if (total >= 50000) {
    return 3;
  }
  return 0;
}

/**
 * Menghitung nominal potongan diskon (dibulatkan ke rupiah terdekat).
 */
export function hitungDiskon(total) {
  const persen = hitungPersenDiskon(total);
  return Math.round((total * persen) / 100);
}

/**
 * Menghitung total akhir yang harus dibayar setelah dikurangi diskon.
 */
export function hitungTotalBayar(total) {
  const diskon = hitungDiskon(total);
  return total - diskon;
}

/**
 * Menghitung uang kembalian pelanggan.
 */
export function hitungKembalian(uangDibayar, totalBayar) {
  return uangDibayar - totalBayar;
}

/**
 * Menghitung kekurangan belanja untuk mencapai tingkat diskon berikutnya.
 * Mengembalikan { kurang, persen } atau null jika sudah di tingkat tertinggi (10%).
 */
export function hitungPetunjukDiskon(total) {
  if (total < 50000) {
    return { kurang: 50000 - total, persen: 3 };
  } else if (total < 100000) {
    return { kurang: 100000 - total, persen: 5 };
  } else if (total < 250000) {
    return { kurang: 250000 - total, persen: 10 };
  }
  return null;
}

/**
 * Menghitung daftar barang terlaris berdasarkan total unit terjual dari riwayat transaksi.
 * Menggunakan nama dari salinan item di transaksi dan mengembalikan maksimal `batas` item.
 */
export function hitungBarangTerlaris(transaksi = [], batas = 5) {
  const peta = {};

  for (let i = 0; i < transaksi.length; i += 1) {
    const items = transaksi[i].items || [];
    for (let j = 0; j < items.length; j += 1) {
      const item = items[j];
      if (!peta[item.kode]) {
        peta[item.kode] = {
          kode: item.kode,
          nama: item.nama,
          terjual: 0,
        };
      }
      peta[item.kode].terjual += Number(item.jumlah || 0);
    }
  }

  return Object.values(peta)
    .sort((a, b) => b.terjual - a.terjual)
    .slice(0, batas);
}

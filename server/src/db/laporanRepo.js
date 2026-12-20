/**
 * Repository khusus query laporan (SQL hanya berada di folder src/db/).
 * Seluruh query menggunakan prepared statement berparameter tanpa penyambungan string.
 */
export function buatLaporanRepo(db) {
  // Barang masuk sudah memakai tanggal WIB (YYYY-MM-DD), dilengkapi barcode produk dan nama admin pencatat
  const stmtBarangMasuk = db.prepare(`
    SELECT
      bm.id,
      bm.tanggal,
      bm.kode,
      bm.nama,
      b.barcode AS barcode,
      bm.jumlah,
      bm.harga_beli,
      bm.catatan,
      p.nama AS pencatat
    FROM barang_masuk bm
    JOIN pengguna p ON p.id = bm.pengguna_id
    LEFT JOIN barang b ON b.kode = bm.kode
    WHERE bm.tanggal >= ? AND bm.tanggal <= ?
    ORDER BY bm.tanggal ASC, bm.id ASC
  `);

  // Detail item terjual dalam rentang UTC eksklusif [dariUtc, sampaiEksklusifUtc)
  // Menyertakan barcode, kasir, dan snapshot harga_beli saat transaksi
  const stmtDetailPenjualan = db.prepare(`
    SELECT
      t.tanggal,
      t.nomor,
      p.nama AS kasir,
      ti.kode,
      ti.nama,
      b.barcode AS barcode,
      ti.jumlah,
      ti.harga_satuan,
      ti.harga_beli,
      ti.subtotal
    FROM transaksi_item ti
    JOIN transaksi t ON t.nomor = ti.transaksi_nomor
    JOIN pengguna p ON p.id = t.pengguna_id
    LEFT JOIN barang b ON b.kode = ti.kode
    WHERE t.tanggal >= ? AND t.tanggal < ?
    ORDER BY t.tanggal ASC, t.nomor ASC, ti.id ASC
  `);

  // Daftar transaksi beserta total HPP (SUM(harga_beli * jumlah) dari salinan transaksi_item)
  const stmtTransaksiDenganHpp = db.prepare(`
    SELECT
      t.nomor,
      t.tanggal,
      p.nama AS kasir,
      t.total AS penjualan_kotor,
      t.persen_diskon,
      t.nilai_diskon,
      t.total_bayar AS omset_bersih,
      COALESCE(SUM(ti.harga_beli * ti.jumlah), 0) AS hpp
    FROM transaksi t
    JOIN pengguna p ON p.id = t.pengguna_id
    LEFT JOIN transaksi_item ti ON ti.transaksi_nomor = t.nomor
    WHERE t.tanggal >= ? AND t.tanggal < ?
    GROUP BY t.nomor
    ORDER BY t.tanggal ASC, t.nomor ASC
  `);

  return {
    ambilBarangMasuk(dariWib, sampaiWib) {
      return stmtBarangMasuk.all(dariWib, sampaiWib);
    },

    ambilBarangKeluar(dariUtc, sampaiEksklusifUtc) {
      return stmtDetailPenjualan.all(dariUtc, sampaiEksklusifUtc);
    },

    ambilTransaksiDenganHpp(dariUtc, sampaiEksklusifUtc) {
      return stmtTransaksiDenganHpp.all(dariUtc, sampaiEksklusifUtc);
    },
  };
}

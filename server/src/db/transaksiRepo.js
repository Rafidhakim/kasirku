/**
 * Repository database untuk tabel `transaksi` dan `transaksi_item`.
 * Seluruh query menggunakan prepared statement berparameter tanpa penyambungan string.
 */
export function buatTransaksiRepo(db) {
  const stmtSemuaNomor = db.prepare('SELECT nomor FROM transaksi');
  const stmtInsertTransaksi = db.prepare(`
    INSERT INTO transaksi (
      nomor, tanggal, pengguna_id, total, persen_diskon,
      nilai_diskon, total_bayar, uang_dibayar, kembalian
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtInsertItem = db.prepare(`
    INSERT INTO transaksi_item (
      transaksi_nomor, kode, nama, harga_satuan, harga_beli, jumlah, subtotal
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtDaftar = db.prepare(`
    SELECT
      t.nomor, t.tanggal, t.total, t.persen_diskon, t.nilai_diskon,
      t.total_bayar, t.uang_dibayar, t.kembalian, p.nama AS kasir
    FROM transaksi t
    JOIN pengguna p ON p.id = t.pengguna_id
    WHERE (? IS NULL OR t.tanggal >= ?)
      AND (? IS NULL OR t.tanggal <= ?)
      AND (? IS NULL OR LOWER(t.nomor) LIKE ?)
    ORDER BY t.tanggal DESC, t.nomor DESC
  `);
  const stmtCariByNomor = db.prepare(`
    SELECT
      t.nomor, t.tanggal, t.total, t.persen_diskon, t.nilai_diskon,
      t.total_bayar, t.uang_dibayar, t.kembalian, p.nama AS kasir
    FROM transaksi t
    JOIN pengguna p ON p.id = t.pengguna_id
    WHERE t.nomor = ?
  `);
  const stmtItemByNomor = db.prepare(`
    SELECT kode, nama, harga_satuan, harga_beli, jumlah, subtotal
    FROM transaksi_item
    WHERE transaksi_nomor = ?
    ORDER BY id ASC
  `);

  return {
    // Membuat nomor transaksi berikutnya "TRX-0001", "TRX-0002", dst.
    buatNomorBerikutnya() {
      const baris = stmtSemuaNomor.all();
      let maks = 0;
      for (let i = 0; i < baris.length; i += 1) {
        const angka = parseInt(String(baris[i].nomor).replace(/\D/g, ''), 10);
        if (!Number.isNaN(angka) && angka > maks) {
          maks = angka;
        }
      }
      return `TRX-${String(maks + 1).padStart(4, '0')}`;
    },

    simpanHeader(trx) {
      return stmtInsertTransaksi.run(
        trx.nomor,
        trx.tanggal,
        trx.penggunaId,
        trx.total,
        trx.persenDiskon,
        trx.nilaiDiskon,
        trx.totalBayar,
        trx.uangDibayar,
        trx.kembalian
      );
    },

    simpanItem(nomorTransaksi, item) {
      return stmtInsertItem.run(
        nomorTransaksi,
        item.kode,
        item.nama,
        item.hargaSatuan,
        item.hargaBeli,
        item.jumlah,
        item.subtotal
      );
    },

    daftar({ dariUtc = null, sampaiUtc = null, q = null } = {}) {
      const pola = q ? `%${q.trim().toLowerCase()}%` : null;
      return stmtDaftar.all(dariUtc, dariUtc, sampaiUtc, sampaiUtc, pola, pola);
    },

    cariByNomor(nomor) {
      return stmtCariByNomor.get(nomor);
    },

    ambilItemsByNomor(nomor) {
      return stmtItemByNomor.all(nomor);
    },

    // Menjalankan fungsi callback dalam satu transaksi database atomik SQLite
    jalankanAtomik(fn) {
      const tx = db.transaction(fn);
      return tx();
    },
  };
}

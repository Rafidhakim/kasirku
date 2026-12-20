/**
 * Repository database untuk tabel `barang_masuk`.
 * Seluruh query menggunakan prepared statement berparameter.
 */
export function buatBarangMasukRepo(db) {
  const stmtTambah = db.prepare(`
    INSERT INTO barang_masuk (
      tanggal, kode, nama, jumlah, harga_beli, catatan, pengguna_id, dibuat_pada
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtDaftar = db.prepare(`
    SELECT
      bm.id, bm.tanggal, bm.kode, bm.nama, bm.jumlah, bm.harga_beli,
      bm.catatan, bm.dibuat_pada, p.nama AS pencatat
    FROM barang_masuk bm
    JOIN pengguna p ON p.id = bm.pengguna_id
    WHERE (? IS NULL OR bm.tanggal >= ?)
      AND (? IS NULL OR bm.tanggal <= ?)
    ORDER BY bm.tanggal DESC, bm.id DESC
  `);

  return {
    tambah(data) {
      const hasil = stmtTambah.run(
        data.tanggal,
        data.kode,
        data.nama,
        data.jumlah,
        data.hargaBeli,
        data.catatan ?? null,
        data.penggunaId,
        data.dibuatPada
      );
      return hasil.lastInsertRowid;
    },

    daftar({ dari = null, sampai = null } = {}) {
      return stmtDaftar.all(dari, dari, sampai, sampai);
    },

    jalankanAtomik(fn) {
      const tx = db.transaction(fn);
      return tx();
    },
  };
}

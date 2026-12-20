/**
 * Membuat seluruh tabel dan indeks database KasirKu jika belum tersedia.
 * Seluruh definisi skema dipusatkan di sini tanpa ORM.
 */
export function inisialisasiSkema(db) {
  // Tabel akun pengguna (admin dan kasir)
  db.exec(`
    CREATE TABLE IF NOT EXISTS pengguna (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      peran TEXT NOT NULL CHECK(peran IN ('admin', 'kasir')),
      password_hash TEXT NOT NULL,
      aktif INTEGER NOT NULL DEFAULT 1,
      token_versi INTEGER NOT NULL DEFAULT 1,
      dibuat_pada TEXT NOT NULL
    );

    -- Tabel master barang; hapus barang memakai soft delete (aktif = 0)
    CREATE TABLE IF NOT EXISTS barang (
      kode TEXT PRIMARY KEY,
      nama TEXT NOT NULL,
      barcode TEXT,
      harga_beli INTEGER NOT NULL CHECK(harga_beli >= 0),
      harga_jual INTEGER NOT NULL CHECK(harga_jual >= 1),
      stok INTEGER NOT NULL CHECK(stok >= 0),
      aktif INTEGER NOT NULL DEFAULT 1
    );

    -- Nama barang harus unik (tidak sensitif huruf besar/kecil) khusus untuk barang aktif
    CREATE UNIQUE INDEX IF NOT EXISTS idx_barang_nama_aktif
      ON barang(nama COLLATE NOCASE)
      WHERE aktif = 1;

    -- Header transaksi penjualan (tanggal dalam ISO 8601 UTC)
    CREATE TABLE IF NOT EXISTS transaksi (
      nomor TEXT PRIMARY KEY,
      tanggal TEXT NOT NULL,
      pengguna_id INTEGER NOT NULL REFERENCES pengguna(id),
      total INTEGER NOT NULL,
      persen_diskon INTEGER NOT NULL,
      nilai_diskon INTEGER NOT NULL,
      total_bayar INTEGER NOT NULL,
      uang_dibayar INTEGER NOT NULL,
      kembalian INTEGER NOT NULL
    );

    -- Detail item transaksi (menyalin nama, harga_satuan, dan harga_beli saat transaksi)
    CREATE TABLE IF NOT EXISTS transaksi_item (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaksi_nomor TEXT NOT NULL REFERENCES transaksi(nomor),
      kode TEXT NOT NULL,
      nama TEXT NOT NULL,
      harga_satuan INTEGER NOT NULL,
      harga_beli INTEGER NOT NULL,
      jumlah INTEGER NOT NULL CHECK(jumlah >= 1),
      subtotal INTEGER NOT NULL
    );

    -- Riwayat stok barang masuk oleh admin (tanggal format YYYY-MM-DD WIB)
    CREATE TABLE IF NOT EXISTS barang_masuk (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      kode TEXT NOT NULL REFERENCES barang(kode),
      nama TEXT NOT NULL,
      jumlah INTEGER NOT NULL CHECK(jumlah >= 1),
      harga_beli INTEGER NOT NULL CHECK(harga_beli >= 0),
      catatan TEXT,
      pengguna_id INTEGER NOT NULL REFERENCES pengguna(id),
      dibuat_pada TEXT NOT NULL
    );

    -- Indeks untuk mempercepat filter riwayat berdasarkan tanggal dan nomor struk
    CREATE INDEX IF NOT EXISTS idx_transaksi_tanggal ON transaksi(tanggal);
    CREATE INDEX IF NOT EXISTS idx_transaksi_item_nomor ON transaksi_item(transaksi_nomor);
    CREATE INDEX IF NOT EXISTS idx_barang_masuk_tanggal ON barang_masuk(tanggal);
  `);

  // Migrasi aman untuk database lama yang belum memiliki kolom barcode pada tabel barang
  const kolomBarang = db.pragma('table_info(barang)');
  const punyaBarcode = kolomBarang.some((kol) => kol.name === 'barcode');
  if (!punyaBarcode) {
    db.exec('ALTER TABLE barang ADD COLUMN barcode TEXT;');
  }

  // Migrasi aman untuk kolom token_versi pada tabel pengguna (invalidasi sesi saat reset password)
  const kolomPengguna = db.pragma('table_info(pengguna)');
  const punyaTokenVersi = kolomPengguna.some((kol) => kol.name === 'token_versi');
  if (!punyaTokenVersi) {
    db.exec('ALTER TABLE pengguna ADD COLUMN token_versi INTEGER NOT NULL DEFAULT 1;');
  }

  // Indeks unik parsial untuk barcode barang aktif (NULL diizinkan agar produk tanpa barcode tidak konflik)
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_barang_barcode_aktif
      ON barang(barcode)
      WHERE barcode IS NOT NULL AND aktif = 1;
  `);
}

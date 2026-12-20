/**
 * Repository database untuk tabel `barang`.
 * Hapus barang memakai soft delete (aktif = 0) agar riwayat transaksi tetap utuh.
 */
export function buatBarangRepo(db) {
  const stmtDaftarAktif = db.prepare(
    'SELECT kode, nama, barcode, harga_beli, harga_jual, stok FROM barang WHERE aktif = 1 ORDER BY kode ASC'
  );
  const stmtCariAktifByKode = db.prepare(
    'SELECT kode, nama, barcode, harga_beli, harga_jual, stok FROM barang WHERE kode = ? AND aktif = 1'
  );
  const stmtCariAktifByBarcode = db.prepare(
    'SELECT kode, nama, barcode, harga_beli, harga_jual, stok FROM barang WHERE barcode = ? AND aktif = 1'
  );
  const stmtCariNamaAktif = db.prepare(
    'SELECT kode FROM barang WHERE aktif = 1 AND nama COLLATE NOCASE = ? AND (? IS NULL OR kode != ?)'
  );
  const stmtCariBarcodeAktif = db.prepare(
    'SELECT kode FROM barang WHERE aktif = 1 AND barcode = ? AND (? IS NULL OR kode != ?)'
  );
  const stmtSemuaKode = db.prepare('SELECT kode FROM barang');
  const stmtHitungSemua = db.prepare('SELECT COUNT(*) AS jumlah FROM barang');
  const stmtTambah = db.prepare(
    'INSERT INTO barang (kode, nama, barcode, harga_beli, harga_jual, stok, aktif) VALUES (?, ?, ?, ?, ?, ?, 1)'
  );
  const stmtUbah = db.prepare(
    'UPDATE barang SET nama = ?, barcode = ?, harga_beli = ?, harga_jual = ?, stok = ? WHERE kode = ? AND aktif = 1'
  );
  const stmtSoftDelete = db.prepare(
    'UPDATE barang SET aktif = 0 WHERE kode = ? AND aktif = 1'
  );
  const stmtKurangiStok = db.prepare(
    'UPDATE barang SET stok = stok - ? WHERE kode = ? AND aktif = 1 AND stok >= ?'
  );
  const stmtTambahStokDanHargaBeli = db.prepare(
    'UPDATE barang SET stok = stok + ?, harga_beli = ? WHERE kode = ? AND aktif = 1'
  );

  return {
    daftarAktif() {
      return stmtDaftarAktif.all();
    },

    cariAktifByKode(kode) {
      return stmtCariAktifByKode.get(kode);
    },

    cariAktifByBarcode(barcode) {
      return stmtCariAktifByBarcode.get(barcode);
    },

    adaNamaAktif(nama, kodeKecuali = null) {
      return Boolean(stmtCariNamaAktif.get(nama, kodeKecuali, kodeKecuali));
    },

    adaBarcodeAktif(barcode, kodeKecuali = null) {
      if (!barcode) return false;
      return Boolean(stmtCariBarcodeAktif.get(barcode, kodeKecuali, kodeKecuali));
    },

    hitungSemua() {
      return stmtHitungSemua.get().jumlah;
    },

    // Mengambil kode baru "B" + 3 digit dari angka kode terbesar (termasuk barang nonaktif)
    buatKodeBerikutnya() {
      const baris = stmtSemuaKode.all();
      let maks = 0;
      for (let i = 0; i < baris.length; i += 1) {
        const angka = parseInt(String(baris[i].kode).replace(/\D/g, ''), 10);
        if (!Number.isNaN(angka) && angka > maks) {
          maks = angka;
        }
      }
      return `B${String(maks + 1).padStart(3, '0')}`;
    },

    tambah({ kode, nama, barcode = null, hargaBeli, hargaJual, stok }) {
      return stmtTambah.run(kode, nama, barcode ?? null, hargaBeli, hargaJual, stok);
    },

    ubah(kode, { nama, barcode = null, hargaBeli, hargaJual, stok }) {
      return stmtUbah.run(nama, barcode ?? null, hargaBeli, hargaJual, stok, kode);
    },

    hapusSoft(kode) {
      return stmtSoftDelete.run(kode);
    },

    kurangiStok(kode, jumlah) {
      return stmtKurangiStok.run(jumlah, kode, jumlah);
    },

    tambahStokDanHargaBeli(kode, jumlah, hargaBeli) {
      return stmtTambahStokDanHargaBeli.run(jumlah, hargaBeli, kode);
    },
  };
}

import { AppError } from '../middleware/errorHandler.js';
import { validasiFilterTanggal, validasiInputBarangMasuk } from './validasi.js';

/**
 * Service logika bisnis pencatatan barang masuk (khusus admin).
 * Menambah stok, memperbarui harga_beli terbaru barang, dan mencatat riwayat secara atomik.
 */
export function buatBarangMasukService({ barangRepo, barangMasukRepo }) {
  function catatBarangMasuk(input, pengguna) {
    const data = validasiInputBarangMasuk(input);

    return barangMasukRepo.jalankanAtomik(() => {
      const barang = barangRepo.cariAktifByKode(data.kode);
      if (!barang) {
        throw new AppError(404, `Barang ${data.kode} tidak ditemukan.`);
      }

      const dibuatPada = new Date().toISOString();

      // Tambah stok dan perbarui harga_beli barang ke harga beli terbaru
      barangRepo.tambahStokDanHargaBeli(barang.kode, data.jumlah, data.hargaBeli);

      const id = barangMasukRepo.tambah({
        tanggal: data.tanggal,
        kode: barang.kode,
        nama: barang.nama,
        jumlah: data.jumlah,
        hargaBeli: data.hargaBeli,
        catatan: data.catatan,
        penggunaId: pengguna.id,
        dibuatPada,
      });

      const barangTerbaru = barangRepo.cariAktifByKode(barang.kode);

      return {
        id: Number(id),
        tanggal: data.tanggal,
        kode: barang.kode,
        nama: barang.nama,
        jumlah: data.jumlah,
        hargaBeli: data.hargaBeli,
        catatan: data.catatan,
        pencatat: pengguna.nama,
        dibuatPada,
        stokTerbaru: barangTerbaru.stok,
      };
    });
  }

  function daftarBarangMasuk({ dari, sampai }) {
    const rentang = validasiFilterTanggal(dari, sampai);
    const rows = barangMasukRepo.daftar(rentang);

    return rows.map((row) => ({
      id: row.id,
      tanggal: row.tanggal,
      kode: row.kode,
      nama: row.nama,
      jumlah: row.jumlah,
      hargaBeli: row.harga_beli,
      catatan: row.catatan,
      pencatat: row.pencatat,
      dibuatPada: row.dibuat_pada,
    }));
  }

  return {
    catatBarangMasuk,
    daftarBarangMasuk,
  };
}

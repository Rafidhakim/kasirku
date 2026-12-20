import { AppError } from '../middleware/errorHandler.js';
import { tanggalHariIniWib, validFormatTanggal } from '../utils/waktu.js';

function adalahBilanganBulat(nilai) {
  if (
    nilai === '' ||
    nilai === null ||
    nilai === undefined ||
    typeof nilai === 'boolean'
  ) {
    return false;
  }
  const angka = Number(nilai);
  return Number.isInteger(angka);
}

/**
 * Menormalisasi barcode: menghapus spasi awal/akhir tanpa mengubah angka nol di depan.
 * Barcode kosong diperlakukan sebagai null agar tidak memicu konflik unique.
 */
export function normalisasiBarcode(nilai) {
  if (nilai === null || nilai === undefined) {
    return null;
  }
  const bersih = String(nilai).trim();
  return bersih === '' ? null : bersih;
}

/**
 * Validasi input tambah / ubah barang dengan pesan bahasa Indonesia yang konsisten.
 */
export function validasiInputBarang(input, barangRepo, kodeKecuali = null) {
  const namaBersih = String(input?.nama ?? '').trim();
  if (!namaBersih) {
    throw new AppError(400, 'Nama barang wajib diisi.');
  }
  if (namaBersih.length > 40) {
    throw new AppError(400, 'Nama barang maksimal 40 karakter.');
  }
  if (barangRepo.adaNamaAktif(namaBersih, kodeKecuali)) {
    throw new AppError(409, 'Nama barang sudah ada.');
  }

  const barcode = normalisasiBarcode(input?.barcode);
  if (barcode && barcode.length > 64) {
    throw new AppError(400, 'Barcode maksimal 64 karakter.');
  }
  if (barcode && barangRepo.adaBarcodeAktif(barcode, kodeKecuali)) {
    throw new AppError(409, 'Barcode sudah digunakan produk lain.');
  }

  if (!adalahBilanganBulat(input?.harga) || Number(input.harga) < 1) {
    throw new AppError(400, 'Harga harus angka bulat minimal 1.');
  }

  if (!adalahBilanganBulat(input?.hargaBeli) || Number(input.hargaBeli) < 0) {
    throw new AppError(400, 'Harga beli harus angka bulat minimal 0.');
  }

  if (!adalahBilanganBulat(input?.stok) || Number(input.stok) < 0) {
    throw new AppError(400, 'Stok harus angka bulat minimal 0.');
  }

  return {
    nama: namaBersih,
    barcode,
    hargaJual: Number(input.harga),
    hargaBeli: Number(input.hargaBeli),
    stok: Number(input.stok),
  };
}

/**
 * Validasi input pencatatan barang masuk (stok bertambah dan harga beli diperbarui).
 */
export function validasiInputBarangMasuk(input) {
  const kode = String(input?.kode ?? '').trim();
  if (!kode) {
    throw new AppError(400, 'Kode barang wajib diisi.');
  }

  if (!adalahBilanganBulat(input?.jumlah) || Number(input.jumlah) < 1) {
    throw new AppError(400, 'Jumlah harus angka bulat minimal 1.');
  }

  if (!adalahBilanganBulat(input?.hargaBeli) || Number(input.hargaBeli) < 0) {
    throw new AppError(400, 'Harga beli harus angka bulat minimal 0.');
  }

  const hariIni = tanggalHariIniWib();
  const tanggal =
    input?.tanggal === undefined || input?.tanggal === null || input?.tanggal === ''
      ? hariIni
      : String(input.tanggal).trim();

  if (!validFormatTanggal(tanggal) || tanggal > hariIni) {
    throw new AppError(400, 'Tanggal tidak valid.');
  }

  const catatanMentah =
    input?.catatan === undefined || input?.catatan === null
      ? ''
      : String(input.catatan).trim();
  if (catatanMentah.length > 100) {
    throw new AppError(400, 'Catatan maksimal 100 karakter.');
  }

  return {
    kode,
    jumlah: Number(input.jumlah),
    hargaBeli: Number(input.hargaBeli),
    tanggal,
    catatan: catatanMentah || null,
  };
}

/**
 * Validasi parameter filter tanggal opsional (dari / sampai berformat YYYY-MM-DD).
 */
export function validasiFilterTanggal(dari, sampai) {
  const hasilDari = dari ? String(dari).trim() : null;
  const hasilSampai = sampai ? String(sampai).trim() : null;

  if (hasilDari && !validFormatTanggal(hasilDari)) {
    throw new AppError(400, 'Tanggal tidak valid.');
  }
  if (hasilSampai && !validFormatTanggal(hasilSampai)) {
    throw new AppError(400, 'Tanggal tidak valid.');
  }

  return { dari: hasilDari, sampai: hasilSampai };
}

export { adalahBilanganBulat };

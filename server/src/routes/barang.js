import express from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { normalisasiBarcode, validasiInputBarang } from '../services/validasi.js';

function bentukBarangRespon(row, adalahAdmin) {
  const dasar = {
    kode: row.kode,
    nama: row.nama,
    barcode: row.barcode ?? null,
    harga: row.harga_jual,
    stok: row.stok,
  };
  if (adalahAdmin) {
    return { ...dasar, hargaBeli: row.harga_beli };
  }
  return dasar;
}

export function buatBarangRouter({
  barangRepo,
  authMiddleware,
  barcodeLookupService,
}) {
  const router = express.Router();

  // Semua peran login dapat melihat daftar barang aktif; kasir tidak menerima hargaBeli
  router.get('/', authMiddleware.wajibLogin, (req, res) => {
    const adalahAdmin = req.pengguna.peran === 'admin';
    const daftar = barangRepo
      .daftarAktif()
      .map((row) => bentukBarangRespon(row, adalahAdmin));
    return res.json(daftar);
  });

  // Pencarian informasi produk dari database eksternal (khusus admin saat mendaftarkan produk)
  router.get(
    '/barcode/:barcode/lookup',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    async (req, res, next) => {
      try {
        const barcode = normalisasiBarcode(req.params.barcode);
        if (!barcode || barcode.length > 64) {
          throw new AppError(400, 'Barcode tidak valid.');
        }

        const hasil = await barcodeLookupService.cariBarcode(barcode);
        if (!hasil.layananTersedia) {
          return res.status(503).json({
            pesan:
              'Layanan pencarian produk sedang tidak tersedia. Silakan isi data secara manual.',
            ...hasil,
          });
        }

        return res.json(hasil);
      } catch (err) {
        return next(err);
      }
    }
  );

  // Pencarian cepat produk aktif berdasarkan barcode (untuk scanner USB HID)
  router.get('/barcode/:barcode', authMiddleware.wajibLogin, (req, res, next) => {
    try {
      const barcode = normalisasiBarcode(req.params.barcode);
      if (!barcode) {
        throw new AppError(400, 'Barcode tidak valid.');
      }

      const row = barangRepo.cariAktifByBarcode(barcode);
      if (!row) {
        throw new AppError(404, 'Barcode belum terdaftar.');
      }

      const adalahAdmin = req.pengguna.peran === 'admin';
      return res.json(bentukBarangRespon(row, adalahAdmin));
    } catch (err) {
      return next(err);
    }
  });

  router.post(
    '/',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const data = validasiInputBarang(req.body, barangRepo);
        const kode = barangRepo.buatKodeBerikutnya();
        barangRepo.tambah({ kode, ...data });

        return res.status(201).json({
          kode,
          nama: data.nama,
          barcode: data.barcode,
          harga: data.hargaJual,
          hargaBeli: data.hargaBeli,
          stok: data.stok,
        });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.put(
    '/:kode',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const { kode } = req.params;
        const ada = barangRepo.cariAktifByKode(kode);
        if (!ada) {
          throw new AppError(404, `Barang ${kode} tidak ditemukan.`);
        }

        const data = validasiInputBarang(req.body, barangRepo, kode);
        barangRepo.ubah(kode, data);

        return res.json({
          kode,
          nama: data.nama,
          barcode: data.barcode,
          harga: data.hargaJual,
          hargaBeli: data.hargaBeli,
          stok: data.stok,
        });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.delete(
    '/:kode',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const { kode } = req.params;
        const hasil = barangRepo.hapusSoft(kode);
        if (hasil.changes === 0) {
          throw new AppError(404, `Barang ${kode} tidak ditemukan.`);
        }
        return res.json({ pesan: 'Barang berhasil dihapus.', kode });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

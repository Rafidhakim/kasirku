import express from 'express';

export function buatBarangMasukRouter({ barangMasukService, authMiddleware }) {
  const router = express.Router();

  router.post(
    '/',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const hasil = barangMasukService.catatBarangMasuk(
          req.body || {},
          req.pengguna
        );
        return res.status(201).json(hasil);
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get(
    '/',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const daftar = barangMasukService.daftarBarangMasuk(req.query);
        return res.json(daftar);
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

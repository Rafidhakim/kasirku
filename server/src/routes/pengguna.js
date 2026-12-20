import express from 'express';

/**
 * Router Manajemen Pengguna — seluruh endpoint wajib login dan khusus peran admin.
 */
export function buatPenggunaRouter({ penggunaService, authMiddleware }) {
  const router = express.Router();

  router.use(authMiddleware.wajibLogin, authMiddleware.wajibPeran('admin'));

  router.get('/', (req, res, next) => {
    try {
      const daftar = penggunaService.daftarPengguna(req.query.q);
      return res.json(daftar);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const baru = await penggunaService.tambahPengguna(req.body || {});
      return res.status(201).json(baru);
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:id', (req, res, next) => {
    try {
      const terbaru = penggunaService.ubahPengguna(
        req.params.id,
        req.body || {},
        req.pengguna
      );
      return res.json(terbaru);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/status', (req, res, next) => {
    try {
      const terbaru = penggunaService.ubahStatusPengguna(
        req.params.id,
        req.body?.aktif,
        req.pengguna
      );
      return res.json(terbaru);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/password', async (req, res, next) => {
    try {
      const hasil = await penggunaService.resetPasswordPengguna(
        req.params.id,
        req.body?.passwordBaru
      );
      return res.json(hasil);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

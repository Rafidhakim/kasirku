import express from 'express';

export function buatTransaksiRouter({ transaksiService, authMiddleware }) {
  const router = express.Router();

  router.post(
    '/',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin', 'kasir'),
    (req, res, next) => {
      try {
        const transaksi = transaksiService.buatTransaksi(
          req.body || {},
          req.pengguna
        );
        return res.status(201).json(transaksi);
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get('/', authMiddleware.wajibLogin, (req, res, next) => {
    try {
      const adalahAdmin = req.pengguna.peran === 'admin';
      const daftar = transaksiService.daftarTransaksi(req.query, adalahAdmin);
      return res.json(daftar);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:nomor', authMiddleware.wajibLogin, (req, res, next) => {
    try {
      const adalahAdmin = req.pengguna.peran === 'admin';
      const transaksi = transaksiService.detailTransaksi(
        req.params.nomor,
        adalahAdmin
      );
      return res.json(transaksi);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

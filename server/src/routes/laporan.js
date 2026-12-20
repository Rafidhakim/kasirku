import express from 'express';
import {
  buatBufferExcelLaporan,
  buatNamaFileExcel,
} from '../services/laporanExcel.js';

const MIME_XLSX =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function buatLaporanRouter({ laporanService, authMiddleware }) {
  const router = express.Router();

  // Pratinjau laporan JSON (khusus admin)
  router.get(
    '/:jenis',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    (req, res, next) => {
      try {
        const hasil = laporanService.ambilLaporan(req.params.jenis, req.query);
        return res.json(hasil);
      } catch (err) {
        return next(err);
      }
    }
  );

  // Ekspor laporan ke berkas Excel .xlsx (khusus admin)
  router.get(
    '/:jenis/ekspor',
    authMiddleware.wajibLogin,
    authMiddleware.wajibPeran('admin'),
    async (req, res, next) => {
      try {
        const laporan = laporanService.ambilLaporan(
          req.params.jenis,
          req.query
        );
        const namaFile = buatNamaFileExcel(laporan);
        const buffer = await buatBufferExcelLaporan(laporan, req.pengguna.nama);

        res.setHeader('Content-Type', MIME_XLSX);
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${namaFile}"`
        );
        res.setHeader('Cache-Control', 'no-store');
        return res.send(Buffer.from(buffer));
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

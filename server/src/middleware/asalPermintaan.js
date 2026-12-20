const METODE_UBAH = new Set(['POST', 'PUT', 'DELETE', 'PATCH']);

/**
 * Perlindungan CSRF tambahan: menolak metode pengubah data jika header Origin ada
 * tetapi tidak cocok dengan CORS_ORIGIN yang diizinkan.
 */
export function buatAsalPermintaanMiddleware(corsOrigin) {
  return (req, res, next) => {
    if (!METODE_UBAH.has(req.method)) {
      return next();
    }

    const origin = req.headers.origin;
    if (origin && origin !== corsOrigin) {
      return res
        .status(403)
        .json({ pesan: 'Asal permintaan tidak diizinkan.' });
    }

    return next();
  };
}

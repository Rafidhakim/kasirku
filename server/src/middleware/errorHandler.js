export class AppError extends Error {
  constructor(status, pesan) {
    super(pesan);
    this.status = status;
    this.pesan = pesan;
  }
}

/**
 * Penanganan error terpusat. Error 500 tidak pernah membocorkan stack trace ke klien.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({ pesan: err.pesan });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ pesan: 'Format JSON tidak valid.' });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ pesan: 'Ukuran data terlalu besar.' });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ pesan: 'Data duplikat terdeteksi.' });
  }

  console.error('[ERROR]', err?.message || err);
  return res.status(500).json({ pesan: 'Terjadi kesalahan pada server.' });
}

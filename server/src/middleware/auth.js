import jwt from 'jsonwebtoken';

/**
 * Middleware autentikasi dan otorisasi berbasis cookie JWT httpOnly.
 */
export function buatAuthMiddleware({ penggunaRepo, jwtSecret, cookieName }) {
  // Memastikan pengguna sudah login dengan token valid dan akun masih aktif di database
  function wajibLogin(req, res, next) {
    const token = req.cookies?.[cookieName];
    if (!token) {
      return res.status(401).json({ pesan: 'Silakan login terlebih dahulu.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch {
      return res
        .status(401)
        .json({ pesan: 'Sesi tidak valid atau sudah berakhir.' });
    }

    const pengguna = penggunaRepo.cariById(payload.id);
    if (!pengguna || pengguna.aktif !== 1) {
      return res
        .status(401)
        .json({ pesan: 'Akun tidak aktif atau tidak ditemukan.' });
    }

    // Validasi token_versi agar sesi lama otomatis tidak berlaku setelah reset password / nonaktif
    if (
      payload.tokenVersi !== undefined &&
      pengguna.token_versi !== payload.tokenVersi
    ) {
      return res
        .status(401)
        .json({ pesan: 'Sesi tidak valid atau sudah berakhir.' });
    }

    // Simpan hanya data aman (tanpa password_hash) pada req.pengguna
    req.pengguna = {
      id: pengguna.id,
      username: pengguna.username,
      nama: pengguna.nama,
      peran: pengguna.peran,
    };
    return next();
  }

  // Memastikan peran pengguna termasuk dalam daftar peran yang diizinkan
  function wajibPeran(...peranDiizinkan) {
    return (req, res, next) => {
      if (!req.pengguna || !peranDiizinkan.includes(req.pengguna.peran)) {
        return res
          .status(403)
          .json({ pesan: 'Anda tidak memiliki izin untuk aksi ini.' });
      }
      return next();
    };
  }

  return { wajibLogin, wajibPeran };
}

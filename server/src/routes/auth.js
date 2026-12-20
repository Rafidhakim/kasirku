import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

// Hash palsu agar waktu respons login tetap mirip saat username tidak ditemukan
const HASH_PALSU = bcrypt.hashSync('password-palsu-kasirku', 10);

export function buatAuthRouter({
  penggunaRepo,
  authMiddleware,
  konfigurasi,
  batasLogin,
}) {
  const router = express.Router();

  const limiterLogin = rateLimit({
    windowMs: batasLogin?.windowMs ?? 15 * 60 * 1000,
    limit: batasLogin?.limit ?? 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { pesan: 'Terlalu banyak percobaan. Coba lagi nanti.' },
  });

  const opsiCookie = {
    httpOnly: true,
    sameSite: 'lax',
    secure: konfigurasi.NODE_ENV === 'production',
    path: '/',
  };

  router.post('/login', limiterLogin, async (req, res, next) => {
    try {
      const username = String(req.body?.username ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      if (!username || !password) {
        await bcrypt.compare(password, HASH_PALSU);
        return res.status(401).json({ pesan: 'Username atau password salah.' });
      }

      const pengguna = penggunaRepo.cariByUsername(username);
      const hashPembanding =
        pengguna && pengguna.aktif === 1 ? pengguna.password_hash : HASH_PALSU;
      const cocok = await bcrypt.compare(password, hashPembanding);

      if (!pengguna || pengguna.aktif !== 1 || !cocok) {
        return res.status(401).json({ pesan: 'Username atau password salah.' });
      }

      const token = jwt.sign(
        {
          id: pengguna.id,
          username: pengguna.username,
          peran: pengguna.peran,
          tokenVersi: pengguna.token_versi ?? 1,
        },
        konfigurasi.JWT_SECRET,
        { expiresIn: konfigurasi.JWT_EXPIRES_IN }
      );

      res.cookie(konfigurasi.COOKIE_NAME, token, {
        ...opsiCookie,
        maxAge: konfigurasi.COOKIE_MAX_AGE_MS,
      });

      return res.json({
        pengguna: {
          id: pengguna.id,
          username: pengguna.username,
          nama: pengguna.nama,
          peran: pengguna.peran,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(konfigurasi.COOKIE_NAME, opsiCookie);
    return res.json({ pesan: 'Berhasil keluar.' });
  });

  router.get('/saya', authMiddleware.wajibLogin, (req, res) => {
    return res.json({ pengguna: req.pengguna });
  });

  router.post(
    '/ganti-password',
    authMiddleware.wajibLogin,
    async (req, res, next) => {
      try {
        const passwordLama = String(req.body?.passwordLama ?? '');
        const passwordBaru = String(req.body?.passwordBaru ?? '');

        const pengguna = penggunaRepo.cariById(req.pengguna.id);
        const lamaCocok = pengguna
          ? await bcrypt.compare(passwordLama, pengguna.password_hash)
          : false;

        if (!lamaCocok) {
          return res.status(400).json({ pesan: 'Password lama salah.' });
        }

        if (passwordBaru.length < 8) {
          return res
            .status(400)
            .json({ pesan: 'Password baru minimal 8 karakter.' });
        }

        const hashBaru = await bcrypt.hash(passwordBaru, 10);
        penggunaRepo.ubahPassword(req.pengguna.id, hashBaru);

        return res.json({ pesan: 'Password berhasil diperbarui.' });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

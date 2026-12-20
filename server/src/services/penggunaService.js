import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler.js';

const PERAN_VALID = new Set(['admin', 'kasir']);
const POLA_USERNAME = /^[a-z0-9._-]+$/;

function bentukPenggunaAman(row) {
  return {
    id: row.id,
    username: row.username,
    nama: row.nama,
    peran: row.peran,
    aktif: row.aktif === 1,
    dibuatPada: row.dibuat_pada,
  };
}

function validasiNamaUsernamePeran(input, penggunaRepo, idKecuali = null) {
  const nama = String(input?.nama ?? '').trim();
  if (!nama) {
    throw new AppError(400, 'Nama lengkap wajib diisi.');
  }
  if (nama.length > 60) {
    throw new AppError(400, 'Nama lengkap maksimal 60 karakter.');
  }

  const username = String(input?.username ?? '').trim().toLowerCase();
  if (!username) {
    throw new AppError(400, 'Username wajib diisi.');
  }
  if (username.length < 3 || username.length > 32) {
    throw new AppError(400, 'Username harus 3 sampai 32 karakter.');
  }
  if (!POLA_USERNAME.test(username)) {
    throw new AppError(
      400,
      'Username hanya boleh huruf kecil, angka, titik, garis bawah, atau tanda hubung.'
    );
  }
  if (penggunaRepo.adaUsernameLain(username, idKecuali)) {
    throw new AppError(409, 'Username sudah digunakan akun lain.');
  }

  const peran = String(input?.peran ?? '').trim().toLowerCase();
  if (!PERAN_VALID.has(peran)) {
    throw new AppError(400, 'Role harus admin atau kasir.');
  }

  return { nama, username, peran };
}

/**
 * Service logika bisnis manajemen pengguna (khusus admin).
 * Melindungi akun admin terakhir agar tidak bisa dinonaktifkan atau diturunkan perannya.
 */
export function buatPenggunaService({ penggunaRepo }) {
  function daftarPengguna(q) {
    return penggunaRepo.daftarSemua(q).map(bentukPenggunaAman);
  }

  async function tambahPengguna(input) {
    const data = validasiNamaUsernamePeran(input, penggunaRepo);
    const password = String(input?.password ?? '');
    if (password.length < 8) {
      throw new AppError(400, 'Password minimal 8 karakter.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const idBaru = penggunaRepo.tambah({
      username: data.username,
      nama: data.nama,
      peran: data.peran,
      passwordHash,
    });

    const tersimpan = penggunaRepo.cariById(idBaru);
    return bentukPenggunaAman(tersimpan);
  }

  function ubahPengguna(idTarget, input, penggunaLogin) {
    const id = Number(idTarget);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'ID pengguna tidak valid.');
    }

    const target = penggunaRepo.cariById(id);
    if (!target) {
      throw new AppError(404, 'Pengguna tidak ditemukan.');
    }

    const data = validasiNamaUsernamePeran(input, penggunaRepo, id);

    // Lindungi admin terakhir yang masih aktif agar tidak diturunkan menjadi kasir
    if (
      target.peran === 'admin' &&
      target.aktif === 1 &&
      data.peran !== 'admin'
    ) {
      if (penggunaRepo.hitungAdminAktif() <= 1) {
        throw new AppError(
          400,
          'Tidak dapat mengubah peran admin terakhir yang masih aktif.'
        );
      }
      if (penggunaLogin.id === id) {
        throw new AppError(
          400,
          'Anda tidak dapat menurunkan peran akun sendiri saat sedang login.'
        );
      }
    }

    penggunaRepo.ubahProfil(id, data);
    const terbaru = penggunaRepo.cariById(id);
    return bentukPenggunaAman(terbaru);
  }

  function ubahStatusPengguna(idTarget, aktifBaru, penggunaLogin) {
    const id = Number(idTarget);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'ID pengguna tidak valid.');
    }

    if (typeof aktifBaru !== 'boolean') {
      throw new AppError(400, 'Status aktif harus berupa boolean.');
    }

    const target = penggunaRepo.cariById(id);
    if (!target) {
      throw new AppError(404, 'Pengguna tidak ditemukan.');
    }

    if (!aktifBaru) {
      if (penggunaLogin.id === id) {
        throw new AppError(400, 'Anda tidak dapat menonaktifkan akun sendiri.');
      }
      if (target.peran === 'admin' && target.aktif === 1) {
        if (penggunaRepo.hitungAdminAktif() <= 1) {
          throw new AppError(
            400,
            'Tidak dapat menonaktifkan admin terakhir yang masih aktif.'
          );
        }
      }
    }

    penggunaRepo.ubahStatus(id, aktifBaru);
    const terbaru = penggunaRepo.cariById(id);
    return bentukPenggunaAman(terbaru);
  }

  async function resetPasswordPengguna(idTarget, passwordBaru) {
    const id = Number(idTarget);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'ID pengguna tidak valid.');
    }

    const target = penggunaRepo.cariById(id);
    if (!target) {
      throw new AppError(404, 'Pengguna tidak ditemukan.');
    }

    const password = String(passwordBaru ?? '');
    if (password.length < 8) {
      throw new AppError(400, 'Password baru minimal 8 karakter.');
    }

    const hashBaru = await bcrypt.hash(password, 10);
    penggunaRepo.ubahPassword(id, hashBaru);

    return {
      pesan: `Password akun ${target.username} berhasil direset.`,
    };
  }

  return {
    daftarPengguna,
    tambahPengguna,
    ubahPengguna,
    ubahStatusPengguna,
    resetPasswordPengguna,
  };
}

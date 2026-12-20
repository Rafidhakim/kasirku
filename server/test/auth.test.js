import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';

describe('Autentikasi, Keamanan, dan Rate Limit', () => {
  let ctx;

  beforeEach(async () => {
    ctx = await mulaiServerUji();
  });

  afterEach(async () => {
    await ctx.tutup();
  });

  it('login benar mengembalikan 200, cookie httpOnly, tanpa password_hash; gagal selalu pesan sama', async () => {
    const sukses = await ctx.loginSebagai('admin', 'Admin#12345');
    assert.equal(sukses.status, 200);
    assert.equal(sukses.json.pengguna.username, 'admin');
    assert.equal(sukses.json.pengguna.peran, 'admin');
    assert.equal('password_hash' in sukses.json.pengguna, false);
    assert.match(sukses.setCookie, /kasirku_sesi=/);
    assert.match(sukses.setCookie, /HttpOnly/i);
    assert.match(sukses.setCookie, /SameSite=Lax/i);

    const passSalah = await ctx.loginSebagai('admin', 'PasswordSalah');
    assert.equal(passSalah.status, 401);
    assert.equal(passSalah.json.pesan, 'Username atau password salah.');

    const userTidakAda = await ctx.loginSebagai('tidakada', 'Admin#12345');
    assert.equal(userTidakAda.status, 401);
    assert.equal(userTidakAda.json.pesan, 'Username atau password salah.');
    assert.equal(passSalah.json.pesan, userTidakAda.json.pesan);
  });

  it('akses tanpa login ke /api/barang ditolak 401, tetapi /api/kesehatan 200', async () => {
    const barang = await ctx.kirim('/api/barang');
    assert.equal(barang.status, 401);

    const kesehatan = await ctx.kirim('/api/kesehatan');
    assert.equal(kesehatan.status, 200);
    assert.deepEqual(kesehatan.json, { status: 'ok' });

    const notFound = await ctx.kirim('/api/rute-tidak-ada');
    assert.equal(notFound.status, 404);
    assert.ok(notFound.json.pesan);
  });

  it('logout menghapus sesi sehingga GET /api/auth/saya menjadi 401', async () => {
    const login = await ctx.loginSebagai('rafid.hakim', 'password');
    const saya = await ctx.kirim('/api/auth/saya', { cookie: login.cookie });
    assert.equal(saya.status, 200);
    assert.equal(saya.json.pengguna.username, 'rafid.hakim');
    assert.equal(saya.teks.includes('password_hash'), false);

    const logout = await ctx.kirim('/api/auth/logout', {
      method: 'POST',
      cookie: login.cookie,
    });
    assert.equal(logout.status, 200);
    assert.match(logout.setCookie, /kasirku_sesi=;/);

    const setelahLogout = await ctx.kirim('/api/auth/saya');
    assert.equal(setelahLogout.status, 401);
  });

  it('ganti-password memvalidasi password lama & panjang minimal 8 karakter, lalu memperbarui login', async () => {
    const login = await ctx.loginSebagai('rafid.hakim', 'password');

    const lamaSalah = await ctx.kirim('/api/auth/ganti-password', {
      method: 'POST',
      cookie: login.cookie,
      body: { passwordLama: 'Salah123', passwordBaru: 'PasswordBaru#1' },
    });
    assert.equal(lamaSalah.status, 400);
    assert.equal(lamaSalah.json.pesan, 'Password lama salah.');

    const terlaluPendek = await ctx.kirim('/api/auth/ganti-password', {
      method: 'POST',
      cookie: login.cookie,
      body: { passwordLama: 'password', passwordBaru: 'pendek7' },
    });
    assert.equal(terlaluPendek.status, 400);
    assert.equal(terlaluPendek.json.pesan, 'Password baru minimal 8 karakter.');

    const sukses = await ctx.kirim('/api/auth/ganti-password', {
      method: 'POST',
      cookie: login.cookie,
      body: { passwordLama: 'password', passwordBaru: 'KasirBaru#99' },
    });
    assert.equal(sukses.status, 200);

    const loginLama = await ctx.loginSebagai('rafid.hakim', 'password');
    assert.equal(loginLama.status, 401);

    const loginBaru = await ctx.loginSebagai('rafid.hakim', 'KasirBaru#99');
    assert.equal(loginBaru.status, 200);
  });

  it('rate limit login mengembalikan 429 setelah melewati batas percobaan gagal', async () => {
    for (let i = 0; i < 10; i += 1) {
      const gagal = await ctx.loginSebagai('admin', `Salah#${i}`);
      assert.equal(gagal.status, 401);
    }

    const diblokir = await ctx.loginSebagai('admin', 'Salah#11');
    assert.equal(diblokir.status, 429);
    assert.equal(
      diblokir.json.pesan,
      'Terlalu banyak percobaan. Coba lagi nanti.'
    );
  });

  it('menolak metode POST dengan Origin tidak diizinkan (403)', async () => {
    const login = await ctx.loginSebagai('admin', 'Admin#12345');
    const ditolak = await ctx.kirim('/api/barang', {
      method: 'POST',
      cookie: login.cookie,
      headers: { Origin: 'https://situs-jahat.example' },
      body: { nama: 'Test', harga: 1000, hargaBeli: 500, stok: 5 },
    });
    assert.equal(ditolak.status, 403);
  });
});

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mulaiServerUji } from './helper.js';
import { jalankanResetAkun } from '../src/scripts/resetAkun.js';
import { jalankanSeed } from '../src/scripts/seed.js';

describe('Manajemen Pengguna, Inisialisasi Ulang Akun, dan Perlindungan Admin', () => {
  let ctx;
  let cookieAdmin;
  let cookieKasir;

  beforeEach(async () => {
    ctx = await mulaiServerUji();
    cookieAdmin = (await ctx.loginSebagai('admin', 'Admin#12345')).cookie;
    cookieKasir = (await ctx.loginSebagai('rafid.hakim', 'password')).cookie;
  });

  afterEach(async () => {
    await ctx.tutup();
  });

  it('inisialisasi akun awal menghasilkan tepat 2 akun resmi, hash bcrypt, idempotent, dan menjaga transaksi lama', async () => {
    // Buat 1 transaksi sebelum reset akun
    const trx = await ctx.kirim('/api/transaksi', {
      method: 'POST',
      cookie: cookieKasir,
      body: { items: [{ kode: 'B001', jumlah: 1 }], uangDibayar: 14000 },
    });
    assert.equal(trx.status, 201);

    // Jalankan resetAkun -> tetap tepat 2 akun dan transaksi tetap utuh
    jalankanResetAkun(ctx.db, { senyap: true });
    // Jalankan seed lagi -> idempotent, tidak menduplikasi akun
    jalankanSeed(ctx.db, { senyap: true });

    const akunDb = ctx.db
      .prepare('SELECT username, nama, peran, aktif, password_hash FROM pengguna ORDER BY id ASC')
      .all();
    assert.equal(akunDb.length, 2);
    assert.equal(akunDb[0].username, 'admin');
    assert.equal(akunDb[0].nama, 'Admin Toko');
    assert.equal(akunDb[0].peran, 'admin');
    assert.match(akunDb[0].password_hash, /^\$2[aby]\$10\$/);
    assert.equal(akunDb[1].username, 'rafid.hakim');
    assert.equal(akunDb[1].nama, 'DTM Rafid Hakim');
    assert.equal(akunDb[1].peran, 'kasir');
    assert.match(akunDb[1].password_hash, /^\$2[aby]\$10\$/);

    // Login ulang kedua akun berhasil dan transaksi lama tetap terbaca
    const loginAdmin = await ctx.loginSebagai('admin', 'Admin#12345');
    assert.equal(loginAdmin.status, 200);
    const loginKasir = await ctx.loginSebagai('rafid.hakim', 'password');
    assert.equal(loginKasir.status, 200);

    const cekTrx = await ctx.kirim('/api/transaksi/TRX-0001', {
      cookie: loginAdmin.cookie,
    });
    assert.equal(cekTrx.status, 200);
    assert.equal(cekTrx.json.kasir, 'DTM Rafid Hakim');
  });

  it('keamanan role: anon 401 dan kasir 403 pada seluruh endpoint /api/pengguna', async () => {
    const endpointUji = [
      { method: 'GET', path: '/api/pengguna' },
      {
        method: 'POST',
        path: '/api/pengguna',
        body: {
          nama: 'Kasir Dua',
          username: 'kasir2',
          password: 'Password#123',
          peran: 'kasir',
        },
      },
      {
        method: 'PUT',
        path: '/api/pengguna/2',
        body: { nama: 'Ubah', username: 'rafid.hakim', peran: 'kasir' },
      },
      {
        method: 'PATCH',
        path: '/api/pengguna/2/status',
        body: { aktif: false },
      },
      {
        method: 'PATCH',
        path: '/api/pengguna/2/password',
        body: { passwordBaru: 'PasswordBaru#1' },
      },
    ];

    for (const ep of endpointUji) {
      const anon = await ctx.kirim(ep.path, { method: ep.method, body: ep.body });
      assert.equal(anon.status, 401);

      const kasir = await ctx.kirim(ep.path, {
        method: ep.method,
        body: ep.body,
        cookie: cookieKasir,
      });
      assert.equal(kasir.status, 403);
    }
  });

  it('CRUD lengkap oleh admin: tambah, cari, edit, reset password (invalidasi sesi), nonaktifkan/aktifkan, dan tidak membocorkan hash', async () => {
    // 1. Daftar awal + pencarian
    const daftarAwal = await ctx.kirim('/api/pengguna', { cookie: cookieAdmin });
    assert.equal(daftarAwal.status, 200);
    assert.equal(daftarAwal.json.length, 2);
    assert.equal(daftarAwal.teks.includes('password_hash'), false);

    const cari = await ctx.kirim('/api/pengguna?q=rafid', { cookie: cookieAdmin });
    assert.equal(cari.status, 200);
    assert.equal(cari.json.length, 1);
    assert.equal(cari.json[0].username, 'rafid.hakim');

    // 2. Tambah kasir baru + validasi duplikat/pendek/role salah
    const dup = await ctx.kirim('/api/pengguna', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Duplikat',
        username: 'rafid.hakim',
        password: 'Password#123',
        peran: 'kasir',
      },
    });
    assert.equal(dup.status, 409);

    const pendek = await ctx.kirim('/api/pengguna', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Budi',
        username: 'budi.kasir',
        password: '123',
        peran: 'kasir',
      },
    });
    assert.equal(pendek.status, 400);

    const roleSalah = await ctx.kirim('/api/pengguna', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Budi',
        username: 'budi.kasir',
        password: 'Password#123',
        peran: 'superadmin',
      },
    });
    assert.equal(roleSalah.status, 400);

    const tambahKasir = await ctx.kirim('/api/pengguna', {
      method: 'POST',
      cookie: cookieAdmin,
      body: {
        nama: 'Budi Santoso',
        username: 'budi.kasir',
        password: 'Password#123',
        peran: 'kasir',
      },
    });
    assert.equal(tambahKasir.status, 201);
    assert.equal(tambahKasir.json.username, 'budi.kasir');
    assert.equal(tambahKasir.teks.includes('password_hash'), false);
    const idBudi = tambahKasir.json.id;

    // 3. Edit nama, username, dan role
    const editBudi = await ctx.kirim(`/api/pengguna/${idBudi}`, {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: 'Budi Admin',
        username: 'budi.admin',
        peran: 'admin',
      },
    });
    assert.equal(editBudi.status, 200);
    assert.equal(editBudi.json.nama, 'Budi Admin');
    assert.equal(editBudi.json.peran, 'admin');

    // 4. Reset password membatalkan sesi lama
    const loginBudiLama = await ctx.loginSebagai('budi.admin', 'Password#123');
    assert.equal(loginBudiLama.status, 200);

    const resetPw = await ctx.kirim(`/api/pengguna/${idBudi}/password`, {
      method: 'PATCH',
      cookie: cookieAdmin,
      body: { passwordBaru: 'ResetBaru#99' },
    });
    assert.equal(resetPw.status, 200);

    // Sesi lama Budi harus langsung 401
    const sesiBudiLama = await ctx.kirim('/api/auth/saya', {
      cookie: loginBudiLama.cookie,
    });
    assert.equal(sesiBudiLama.status, 401);

    // Login dengan password baru berhasil
    const loginBudiBaru = await ctx.loginSebagai('budi.admin', 'ResetBaru#99');
    assert.equal(loginBudiBaru.status, 200);

    // 5. Nonaktifkan akun -> tidak bisa login; aktifkan kembali -> bisa login
    const nonaktif = await ctx.kirim(`/api/pengguna/${idBudi}/status`, {
      method: 'PATCH',
      cookie: cookieAdmin,
      body: { aktif: false },
    });
    assert.equal(nonaktif.status, 200);
    assert.equal(nonaktif.json.aktif, false);

    const loginNonaktif = await ctx.loginSebagai('budi.admin', 'ResetBaru#99');
    assert.equal(loginNonaktif.status, 401);

    const aktifLagi = await ctx.kirim(`/api/pengguna/${idBudi}/status`, {
      method: 'PATCH',
      cookie: cookieAdmin,
      body: { aktif: true },
    });
    assert.equal(aktifLagi.status, 200);
    assert.equal(aktifLagi.json.aktif, true);

    const loginAktif = await ctx.loginSebagai('budi.admin', 'ResetBaru#99');
    assert.equal(loginAktif.status, 200);
  });

  it('perlindungan admin terakhir: tidak bisa menonaktifkan atau menurunkan peran admin terakhir', async () => {
    const daftar = await ctx.kirim('/api/pengguna', { cookie: cookieAdmin });
    const adminUtama = daftar.json.find((u) => u.username === 'admin');

    // Tidak bisa menonaktifkan akun admin sendiri / terakhir
    const nonaktifSendiri = await ctx.kirim(
      `/api/pengguna/${adminUtama.id}/status`,
      {
        method: 'PATCH',
        cookie: cookieAdmin,
        body: { aktif: false },
      }
    );
    assert.equal(nonaktifSendiri.status, 400);

    // Tidak bisa menurunkan peran admin terakhir menjadi kasir
    const turunPeran = await ctx.kirim(`/api/pengguna/${adminUtama.id}`, {
      method: 'PUT',
      cookie: cookieAdmin,
      body: {
        nama: adminUtama.nama,
        username: adminUtama.username,
        peran: 'kasir',
      },
    });
    assert.equal(turunPeran.status, 400);
    assert.match(turunPeran.json.pesan, /admin terakhir/i);
  });
});

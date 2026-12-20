/**
 * Repository database untuk tabel `pengguna`.
 * Seluruh query menggunakan prepared statement berparameter.
 */
export function buatPenggunaRepo(db) {
  const stmtCariByUsername = db.prepare(
    'SELECT id, username, nama, peran, password_hash, aktif, token_versi, dibuat_pada FROM pengguna WHERE username = ?'
  );
  const stmtCariById = db.prepare(
    'SELECT id, username, nama, peran, password_hash, aktif, token_versi, dibuat_pada FROM pengguna WHERE id = ?'
  );
  const stmtDaftarSemua = db.prepare(`
    SELECT id, username, nama, peran, aktif, dibuat_pada
    FROM pengguna
    WHERE (? IS NULL OR LOWER(nama) LIKE ? OR LOWER(username) LIKE ?)
    ORDER BY id ASC
  `);
  const stmtCariUsernameLain = db.prepare(
    'SELECT id FROM pengguna WHERE username = ? AND (? IS NULL OR id != ?)'
  );
  const stmtHitungSemua = db.prepare('SELECT COUNT(*) AS jumlah FROM pengguna');
  const stmtHitungAdminAktif = db.prepare(
    "SELECT COUNT(*) AS jumlah FROM pengguna WHERE peran = 'admin' AND aktif = 1"
  );
  const stmtTambah = db.prepare(
    'INSERT INTO pengguna (username, nama, peran, password_hash, aktif, token_versi, dibuat_pada) VALUES (?, ?, ?, ?, 1, 1, ?)'
  );
  const stmtUbahProfil = db.prepare(
    'UPDATE pengguna SET nama = ?, username = ?, peran = ? WHERE id = ?'
  );
  const stmtUbahStatus = db.prepare(
    'UPDATE pengguna SET aktif = ?, token_versi = token_versi + 1 WHERE id = ?'
  );
  const stmtUbahPassword = db.prepare(
    'UPDATE pengguna SET password_hash = ?, token_versi = token_versi + 1 WHERE id = ?'
  );

  // Prepared statements khusus inisialisasi ulang akun secara aman tanpa menghapus transaksi
  const stmtSemuaIdPeran = db.prepare('SELECT id, username, peran FROM pengguna');
  const stmtRenameSementara = db.prepare(
    'UPDATE pengguna SET username = ? WHERE id = ?'
  );
  const stmtRemapTransaksi = db.prepare(
    'UPDATE transaksi SET pengguna_id = ? WHERE pengguna_id = ?'
  );
  const stmtRemapBarangMasuk = db.prepare(
    'UPDATE barang_masuk SET pengguna_id = ? WHERE pengguna_id = ?'
  );
  const stmtHapusSelainDua = db.prepare(
    'DELETE FROM pengguna WHERE id NOT IN (?, ?)'
  );

  return {
    cariByUsername(username) {
      return stmtCariByUsername.get(String(username || '').trim().toLowerCase());
    },

    cariById(id) {
      return stmtCariById.get(id);
    },

    daftarSemua(q = null) {
      const pola = q ? `%${String(q).trim().toLowerCase()}%` : null;
      return stmtDaftarSemua.all(pola, pola, pola);
    },

    adaUsernameLain(username, idKecuali = null) {
      const bersih = String(username || '').trim().toLowerCase();
      return Boolean(stmtCariUsernameLain.get(bersih, idKecuali, idKecuali));
    },

    hitungSemua() {
      return stmtHitungSemua.get().jumlah;
    },

    hitungAdminAktif() {
      return stmtHitungAdminAktif.get().jumlah;
    },

    tambah({ username, nama, peran, passwordHash, dibuatPada }) {
      const res = stmtTambah.run(
        username.trim().toLowerCase(),
        nama.trim(),
        peran,
        passwordHash,
        dibuatPada || new Date().toISOString()
      );
      return Number(res.lastInsertRowid);
    },

    ubahProfil(id, { nama, username, peran }) {
      return stmtUbahProfil.run(
        nama.trim(),
        username.trim().toLowerCase(),
        peran,
        id
      );
    },

    ubahStatus(id, aktif) {
      return stmtUbahStatus.run(aktif ? 1 : 0, id);
    },

    ubahPassword(id, passwordHashBaru) {
      return stmtUbahPassword.run(passwordHashBaru, id);
    },

    /**
     * Mengganti seluruh akun lama dengan dua akun awal (admin & kasir) secara atomik.
     * Seluruh referensi FK pada `transaksi` dan `barang_masuk` dipetakan ulang ke akun baru
     * sehingga tidak ada satu pun data operasional yang hilang.
     */
    resetAkunAwalAtomik({ adminBaru, kasirBaru }) {
      const tx = db.transaction(() => {
        const akunLama = stmtSemuaIdPeran.all();
        const sekarang = new Date().toISOString();

        // Ubah username akun lama sementara agar tidak bentrok dengan unique constraint
        for (let i = 0; i < akunLama.length; i += 1) {
          const lama = akunLama[i];
          stmtRenameSementara.run(`__migrasi_${lama.id}_${Date.now()}`, lama.id);
        }

        // Buat dua akun awal baru
        const idAdminBaru = Number(
          stmtTambah.run(
            adminBaru.username.trim().toLowerCase(),
            adminBaru.nama.trim(),
            'admin',
            adminBaru.passwordHash,
            sekarang
          ).lastInsertRowid
        );

        const idKasirBaru = Number(
          stmtTambah.run(
            kasirBaru.username.trim().toLowerCase(),
            kasirBaru.nama.trim(),
            'kasir',
            kasirBaru.passwordHash,
            sekarang
          ).lastInsertRowid
        );

        // Petakan ulang relasi FK di transaksi dan barang_masuk sesuai peran akun lama
        for (let i = 0; i < akunLama.length; i += 1) {
          const lama = akunLama[i];
          const targetId = lama.peran === 'admin' ? idAdminBaru : idKasirBaru;
          stmtRemapTransaksi.run(targetId, lama.id);
          stmtRemapBarangMasuk.run(targetId, lama.id);
        }

        // Hapus seluruh akun lama setelah referensi aman dipetakan
        stmtHapusSelainDua.run(idAdminBaru, idKasirBaru);

        return { idAdminBaru, idKasirBaru, jumlahAkunLamaDihapus: akunLama.length };
      });

      return tx();
    },
  };
}

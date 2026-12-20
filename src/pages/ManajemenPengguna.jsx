import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyRound,
  Pencil,
  Search,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { apiPengguna } from '../api/klien';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { formatTanggalPendek, tanggalWIB } from '../utils/format';
import styles from './ManajemenPengguna.module.css';

export function ManajemenPengguna() {
  const { pengguna: penggunaLogin } = useAuth();
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [kataKunci, setKataKunci] = useState('');
  const [pesanSukses, setPesanSukses] = useState('');
  const timerSuksesRef = useRef(null);

  // State modal Tambah / Edit
  const [modalFormBuka, setModalFormBuka] = useState(false);
  const [akunDiedit, setAkunDiedit] = useState(null);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [peran, setPeran] = useState('kasir');
  const [password, setPassword] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [errorForm, setErrorForm] = useState('');
  const [menyimpanForm, setMenyimpanForm] = useState(false);

  // State modal Reset Password
  const [akunResetPw, setAkunResetPw] = useState(null);
  const [pwBaru, setPwBaru] = useState('');
  const [pwKonfirmasi, setPwKonfirmasi] = useState('');
  const [errorResetPw, setErrorResetPw] = useState('');
  const [menyimpanPw, setMenyimpanPw] = useState(false);

  // State modal Konfirmasi Nonaktifkan / Aktifkan
  const [akunStatus, setAkunStatus] = useState(null);
  const [errorStatus, setErrorStatus] = useState('');

  useEffect(() => {
    return () => {
      if (timerSuksesRef.current) {
        window.clearTimeout(timerSuksesRef.current);
      }
    };
  }, []);

  const tampilkanSukses = (teks) => {
    setPesanSukses(teks);
    if (timerSuksesRef.current) {
      window.clearTimeout(timerSuksesRef.current);
    }
    timerSuksesRef.current = window.setTimeout(() => {
      setPesanSukses('');
    }, 4500);
  };

  const muatDaftar = useCallback(async () => {
    setMemuat(true);
    setGalat('');
    try {
      const data = await apiPengguna.daftar();
      setDaftar(Array.isArray(data) ? data : []);
    } catch (err) {
      setGalat(err.pesan || 'Gagal memuat daftar pengguna.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muatDaftar();
  }, [muatDaftar]);

  const statistik = useMemo(() => {
    let aktif = 0;
    let nonaktif = 0;
    for (let i = 0; i < daftar.length; i += 1) {
      if (daftar[i].aktif) aktif += 1;
      else nonaktif += 1;
    }
    return { total: daftar.length, aktif, nonaktif };
  }, [daftar]);

  const daftarTersaring = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    if (!q) return daftar;
    return daftar.filter(
      (u) =>
        u.nama.toLowerCase().includes(q) || u.username.toLowerCase().includes(q)
    );
  }, [daftar, kataKunci]);

  const bukaModalTambah = () => {
    setAkunDiedit(null);
    setNama('');
    setUsername('');
    setPeran('kasir');
    setPassword('');
    setKonfirmasiPassword('');
    setErrorForm('');
    setModalFormBuka(true);
  };

  const bukaModalEdit = (akun) => {
    setAkunDiedit(akun);
    setNama(akun.nama);
    setUsername(akun.username);
    setPeran(akun.peran);
    setPassword('');
    setKonfirmasiPassword('');
    setErrorForm('');
    setModalFormBuka(true);
  };

  const tutupModalForm = () => {
    setModalFormBuka(false);
    setAkunDiedit(null);
    setErrorForm('');
  };

  const handleSimpanForm = async (event) => {
    event.preventDefault();
    if (menyimpanForm) return;
    setErrorForm('');

    if (!nama.trim()) {
      setErrorForm('Nama lengkap wajib diisi.');
      return;
    }
    if (!username.trim()) {
      setErrorForm('Username wajib diisi.');
      return;
    }

    if (!akunDiedit) {
      if (password.length < 8) {
        setErrorForm('Password minimal 8 karakter.');
        return;
      }
      if (password !== konfirmasiPassword) {
        setErrorForm('Konfirmasi password tidak sama.');
        return;
      }
    }

    setMenyimpanForm(true);
    try {
      if (akunDiedit) {
        await apiPengguna.ubah(akunDiedit.id, {
          nama: nama.trim(),
          username: username.trim().toLowerCase(),
          peran,
        });
        tampilkanSukses(`Data pengguna ${nama.trim()} berhasil diperbarui.`);
      } else {
        await apiPengguna.tambah({
          nama: nama.trim(),
          username: username.trim().toLowerCase(),
          password,
          peran,
        });
        tampilkanSukses(`Akun ${username.trim().toLowerCase()} berhasil dibuat.`);
      }
      tutupModalForm();
      await muatDaftar();
    } catch (err) {
      setErrorForm(err.pesan || 'Gagal menyimpan data pengguna.');
    } finally {
      setMenyimpanForm(false);
    }
  };

  const bukaModalResetPw = (akun) => {
    setAkunResetPw(akun);
    setPwBaru('');
    setPwKonfirmasi('');
    setErrorResetPw('');
  };

  const handleSimpanResetPw = async (event) => {
    event.preventDefault();
    if (menyimpanPw || !akunResetPw) return;
    setErrorResetPw('');

    if (pwBaru.length < 8) {
      setErrorResetPw('Password baru minimal 8 karakter.');
      return;
    }
    if (pwBaru !== pwKonfirmasi) {
      setErrorResetPw('Konfirmasi password baru tidak sama.');
      return;
    }

    setMenyimpanPw(true);
    try {
      const hasil = await apiPengguna.resetPassword(akunResetPw.id, pwBaru);
      setAkunResetPw(null);
      tampilkanSukses(hasil.pesan || 'Password berhasil direset.');
    } catch (err) {
      setErrorResetPw(err.pesan || 'Gagal mereset password.');
    } finally {
      setMenyimpanPw(false);
    }
  };

  const handleKonfirmasiStatus = async () => {
    if (!akunStatus) return;
    setErrorStatus('');
    try {
      const statusBaru = !akunStatus.aktif;
      await apiPengguna.ubahStatus(akunStatus.id, statusBaru);
      tampilkanSukses(
        statusBaru
          ? `Akun ${akunStatus.username} berhasil diaktifkan kembali.`
          : `Akun ${akunStatus.username} berhasil dinonaktifkan.`
      );
      setAkunStatus(null);
      await muatDaftar();
    } catch (err) {
      setErrorStatus(err.pesan || 'Gagal mengubah status akun.');
      setAkunStatus(null);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.statsGrid} aria-label="Ringkasan akun pengguna">
        <StatCard
          icon={Users}
          title="Total Pengguna"
          value={statistik.total}
          description="Seluruh akun terdaftar"
          warna="blue"
        />
        <StatCard
          icon={UserCheck}
          title="Akun Aktif"
          value={statistik.aktif}
          description="Dapat masuk ke aplikasi"
          warna="green"
        />
        <StatCard
          icon={UserX}
          title="Akun Nonaktif"
          value={statistik.nonaktif}
          description="Akses login diblokir"
          warna="red"
        />
      </section>

      {pesanSukses && <Alert variant="success">{pesanSukses}</Alert>}
      {errorStatus && <Alert variant="error">{errorStatus}</Alert>}

      <Card
        title="Daftar Pengguna"
        action={
          <Button
            variant="primary"
            onClick={bukaModalTambah}
            aria-label="Tambah akun pengguna baru"
          >
            <UserPlus size={17} aria-hidden="true" />
            <span>Tambah Pengguna</span>
          </Button>
        }
      >
        <div className={styles.controls}>
          <div className={styles.searchBox}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari nama atau username..."
              className={styles.searchInput}
              aria-label="Cari pengguna berdasarkan nama atau username"
            />
          </div>
        </div>

        {memuat ? (
          <p className={styles.loadingText}>Memuat data...</p>
        ) : galat ? (
          <div className={styles.errorWrap}>
            <Alert variant="error">{galat}</Alert>
            <Button variant="primary" onClick={muatDaftar}>
              Coba lagi
            </Button>
          </div>
        ) : daftarTersaring.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Pengguna tidak ditemukan."
            description="Coba ubah kata kunci pencarian Anda."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Nama Lengkap</th>
                  <th>Username</th>
                  <th className={styles.colCenter}>Role</th>
                  <th className={styles.colCenter}>Status</th>
                  <th>Dibuat Pada</th>
                  <th className={styles.colAction}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftarTersaring.map((akun) => {
                  const adalahSendiri = penggunaLogin?.id === akun.id;
                  const tanggalDibuat = akun.dibuatPada
                    ? formatTanggalPendek(tanggalWIB(new Date(akun.dibuatPada)))
                    : '-';

                  return (
                    <tr key={akun.id}>
                      <td className={styles.namaCell}>
                        {akun.nama}
                        {adalahSendiri && (
                          <span className={styles.selfTag}> (Anda)</span>
                        )}
                      </td>
                      <td className={styles.usernameCell}>@{akun.username}</td>
                      <td className={styles.colCenter}>
                        <Badge
                          variant={akun.peran === 'admin' ? 'warning' : 'success'}
                        >
                          {akun.peran === 'admin' ? 'Admin' : 'Kasir'}
                        </Badge>
                      </td>
                      <td className={styles.colCenter}>
                        <Badge variant={akun.aktif ? 'success' : 'danger'}>
                          {akun.aktif ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className={`${styles.dateCell} tabular-nums`}>
                        {tanggalDibuat}
                      </td>
                      <td className={styles.colAction}>
                        <div className={styles.actionGroup}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => bukaModalEdit(akun)}
                            aria-label={`Edit pengguna ${akun.nama}`}
                            title={`Edit ${akun.nama}`}
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => bukaModalResetPw(akun)}
                            aria-label={`Reset password ${akun.nama}`}
                            title={`Reset password ${akun.nama}`}
                          >
                            <KeyRound size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className={`${styles.iconBtn} ${
                              akun.aktif ? styles.dangerBtn : styles.successBtn
                            }`}
                            disabled={adalahSendiri && akun.aktif}
                            onClick={() => {
                              setErrorStatus('');
                              setAkunStatus(akun);
                            }}
                            aria-label={
                              akun.aktif
                                ? `Nonaktifkan akun ${akun.nama}`
                                : `Aktifkan akun ${akun.nama}`
                            }
                            title={
                              adalahSendiri && akun.aktif
                                ? 'Tidak dapat menonaktifkan akun sendiri'
                                : akun.aktif
                                  ? `Nonaktifkan ${akun.nama}`
                                  : `Aktifkan ${akun.nama}`
                            }
                          >
                            {akun.aktif ? (
                              <UserX size={15} aria-hidden="true" />
                            ) : (
                              <UserCheck size={15} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal Tambah / Edit Pengguna */}
      <Modal
        isOpen={modalFormBuka}
        title={akunDiedit ? 'Edit Pengguna' : 'Tambah Pengguna'}
        onCancel={tutupModalForm}
      >
        <form className={styles.form} onSubmit={handleSimpanForm} noValidate>
          <div className={styles.field}>
            <label htmlFor="usr-nama" className={styles.label}>
              Nama Lengkap
            </label>
            <input
              id="usr-nama"
              type="text"
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                if (errorForm) setErrorForm('');
              }}
              placeholder="Contoh: Siti Rahma"
              className={styles.input}
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="usr-username" className={styles.label}>
              Username
            </label>
            <input
              id="usr-username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (errorForm) setErrorForm('');
              }}
              placeholder="Contoh: siti.rahma"
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="usr-role" className={styles.label}>
              Role
            </label>
            <select
              id="usr-role"
              value={peran}
              onChange={(e) => {
                setPeran(e.target.value);
                if (errorForm) setErrorForm('');
              }}
              className={styles.select}
            >
              <option value="kasir">Kasir</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {!akunDiedit && (
            <>
              <div className={styles.field}>
                <label htmlFor="usr-password" className={styles.label}>
                  Password
                </label>
                <input
                  id="usr-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorForm) setErrorForm('');
                  }}
                  placeholder="Minimal 8 karakter"
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="usr-password-konf" className={styles.label}>
                  Konfirmasi Password
                </label>
                <input
                  id="usr-password-konf"
                  type="password"
                  autoComplete="new-password"
                  value={konfirmasiPassword}
                  onChange={(e) => {
                    setKonfirmasiPassword(e.target.value);
                    if (errorForm) setErrorForm('');
                  }}
                  placeholder="Ulangi password"
                  className={styles.input}
                />
              </div>
            </>
          )}

          {errorForm && <Alert variant="error">{errorForm}</Alert>}

          <div className={styles.modalActions}>
            <Button
              variant="ghost"
              onClick={tutupModalForm}
              disabled={menyimpanForm}
            >
              Batal
            </Button>
            <Button variant="primary" type="submit" disabled={menyimpanForm}>
              {menyimpanForm ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Reset Password */}
      <Modal
        isOpen={Boolean(akunResetPw)}
        title={
          akunResetPw
            ? `Reset Password — ${akunResetPw.username}`
            : 'Reset Password'
        }
        onCancel={() => setAkunResetPw(null)}
      >
        <form className={styles.form} onSubmit={handleSimpanResetPw} noValidate>
          <div className={styles.field}>
            <label htmlFor="reset-pw-baru" className={styles.label}>
              Password Baru
            </label>
            <input
              id="reset-pw-baru"
              type="password"
              autoComplete="new-password"
              value={pwBaru}
              onChange={(e) => {
                setPwBaru(e.target.value);
                if (errorResetPw) setErrorResetPw('');
              }}
              placeholder="Minimal 8 karakter"
              className={styles.input}
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="reset-pw-konf" className={styles.label}>
              Konfirmasi Password Baru
            </label>
            <input
              id="reset-pw-konf"
              type="password"
              autoComplete="new-password"
              value={pwKonfirmasi}
              onChange={(e) => {
                setPwKonfirmasi(e.target.value);
                if (errorResetPw) setErrorResetPw('');
              }}
              placeholder="Ulangi password baru"
              className={styles.input}
            />
          </div>

          {errorResetPw && <Alert variant="error">{errorResetPw}</Alert>}

          <div className={styles.modalActions}>
            <Button
              variant="ghost"
              onClick={() => setAkunResetPw(null)}
              disabled={menyimpanPw}
            >
              Batal
            </Button>
            <Button variant="primary" type="submit" disabled={menyimpanPw}>
              {menyimpanPw ? 'Menyimpan...' : 'Simpan Password'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Nonaktifkan / Aktifkan */}
      <Modal
        isOpen={Boolean(akunStatus)}
        title={
          akunStatus?.aktif ? 'Nonaktifkan Akun?' : 'Aktifkan Kembali Akun?'
        }
        message={
          akunStatus
            ? akunStatus.aktif
              ? `Nonaktifkan akun ${akunStatus.nama} (@${akunStatus.username})? Akun ini tidak akan bisa login, namun riwayat transaksinya tetap tersimpan.`
              : `Aktifkan kembali akun ${akunStatus.nama} (@${akunStatus.username}) agar dapat login kembali?`
            : ''
        }
        cancelLabel="Batal"
        confirmLabel={akunStatus?.aktif ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
        confirmVariant={akunStatus?.aktif ? 'danger' : 'primary'}
        onCancel={() => setAkunStatus(null)}
        onConfirm={handleKonfirmasiStatus}
      />
    </div>
  );
}

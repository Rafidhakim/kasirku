import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Modal } from './ui/Modal';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import styles from './GantiPasswordModal.module.css';

export function GantiPasswordModal({ isOpen, onClose, onSukses }) {
  const { gantiPassword } = useAuth();
  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [pesanError, setPesanError] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  const resetDanTutup = () => {
    setPasswordLama('');
    setPasswordBaru('');
    setKonfirmasi('');
    setPesanError('');
    setMenyimpan(false);
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setPesanError('');

    if (!passwordLama || !passwordBaru || !konfirmasi) {
      setPesanError('Semua kolom password wajib diisi.');
      return;
    }

    if (passwordBaru.length < 8) {
      setPesanError('Password baru minimal 8 karakter.');
      return;
    }

    if (passwordBaru !== konfirmasi) {
      setPesanError('Konfirmasi password tidak sama.');
      return;
    }

    setMenyimpan(true);
    const hasil = await gantiPassword(passwordLama, passwordBaru);
    setMenyimpan(false);

    if (!hasil.ok) {
      setPesanError(hasil.pesan);
      return;
    }

    resetDanTutup();
    onSukses();
  };

  return (
    <Modal isOpen={isOpen} title="Ganti Password" onCancel={resetDanTutup}>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="pw-lama" className={styles.label}>
            Password Lama
          </label>
          <input
            id="pw-lama"
            type="password"
            autoComplete="current-password"
            value={passwordLama}
            onChange={(e) => {
              setPasswordLama(e.target.value);
              if (pesanError) setPesanError('');
            }}
            className={styles.input}
            autoFocus
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="pw-baru" className={styles.label}>
            Password Baru
          </label>
          <input
            id="pw-baru"
            type="password"
            autoComplete="new-password"
            value={passwordBaru}
            onChange={(e) => {
              setPasswordBaru(e.target.value);
              if (pesanError) setPesanError('');
            }}
            placeholder="Minimal 8 karakter"
            className={styles.input}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="pw-konfirmasi" className={styles.label}>
            Ulangi Password Baru
          </label>
          <input
            id="pw-konfirmasi"
            type="password"
            autoComplete="new-password"
            value={konfirmasi}
            onChange={(e) => {
              setKonfirmasi(e.target.value);
              if (pesanError) setPesanError('');
            }}
            className={styles.input}
          />
        </div>

        {pesanError && <Alert variant="error">{pesanError}</Alert>}

        <div className={styles.actions}>
          <Button variant="ghost" onClick={resetDanTutup} disabled={menyimpan}>
            Batal
          </Button>
          <Button variant="primary" type="submit" disabled={menyimpan}>
            {menyimpan ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

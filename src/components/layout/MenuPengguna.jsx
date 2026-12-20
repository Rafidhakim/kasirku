import { useEffect, useRef, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';
import { Alert } from '../ui/Alert';
import { GantiPasswordModal } from '../GantiPasswordModal';
import styles from './MenuPengguna.module.css';

function ambilInisial(nama) {
  const kata = String(nama || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (kata.length === 0) return 'U';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return `${kata[0][0]}${kata[kata.length - 1][0]}`.toUpperCase();
}

export function MenuPengguna() {
  const { pengguna } = useAuth();
  const [terbuka, setTerbuka] = useState(false);
  const [modalPasswordBuka, setModalPasswordBuka] = useState(false);
  const [pesanSukses, setPesanSukses] = useState('');
  const wadahRef = useRef(null);
  const timerSuksesRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerSuksesRef.current) {
        window.clearTimeout(timerSuksesRef.current);
      }
    };
  }, []);

  // Tutup dropdown saat klik di luar atau menekan Escape
  useEffect(() => {
    if (!terbuka) return undefined;

    const handleClickOutside = (event) => {
      if (wadahRef.current && !wadahRef.current.contains(event.target)) {
        setTerbuka(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setTerbuka(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [terbuka]);

  if (!pengguna) {
    return null;
  }

  const labelPeran = pengguna.peran === 'admin' ? 'Admin' : 'Kasir';
  const inisial = ambilInisial(pengguna.nama);

  const handleSuksesGantiPassword = () => {
    setPesanSukses('Password berhasil diperbarui.');
    if (timerSuksesRef.current) {
      window.clearTimeout(timerSuksesRef.current);
    }
    timerSuksesRef.current = window.setTimeout(() => {
      setPesanSukses('');
    }, 3500);
  };

  return (
    <div className={styles.wrapper} ref={wadahRef}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setTerbuka((prev) => !prev)}
        aria-label={`Menu akun ${pengguna.nama}`}
        aria-expanded={terbuka}
        aria-haspopup="true"
      >
        <div className={styles.profileText}>
          <span className={styles.profileName}>{pengguna.nama}</span>
          <span className={styles.profileRole}>{labelPeran}</span>
        </div>
        <div className={styles.avatar} aria-hidden="true">
          {inisial}
        </div>
      </button>

      {terbuka && (
        <div className={styles.panel} role="region" aria-label="Info pengguna">
          <div className={styles.panelInfo}>
            <p className={styles.panelName}>{pengguna.nama}</p>
            <p className={styles.panelUsername}>@{pengguna.username}</p>
            <Badge variant={pengguna.peran === 'admin' ? 'warning' : 'success'}>
              {labelPeran}
            </Badge>
          </div>
          <div className={styles.panelActions}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => {
                setTerbuka(false);
                setModalPasswordBuka(true);
              }}
            >
              <KeyRound size={16} aria-hidden="true" />
              <span>Ganti Password</span>
            </button>
          </div>
        </div>
      )}

      {pesanSukses && (
        <div className={styles.toast}>
          <Alert variant="success">{pesanSukses}</Alert>
        </div>
      )}

      <GantiPasswordModal
        isOpen={modalPasswordBuka}
        onClose={() => setModalPasswordBuka(false)}
        onSukses={handleSuksesGantiPassword}
      />
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKasir } from '../context/KasirContext';
import { Badge } from './ui/Badge';
import { statusStok } from '../utils/format';
import styles from './NotifikasiStok.module.css';

const MAKS_TAMPIL = 6;

export function NotifikasiStok() {
  const { pengguna } = useAuth();
  const { state } = useKasir();
  const [terbuka, setTerbuka] = useState(false);
  const wadahRef = useRef(null);

  // Kumpulkan barang berstatus "habis" dan "hampir", urutkan yang habis lebih dulu
  const daftarBermasalah = useMemo(() => {
    return state.barang
      .filter((barang) => {
        const status = statusStok(barang.stok);
        return status === 'habis' || status === 'hampir';
      })
      .sort((a, b) => {
        const statusA = statusStok(a.stok) === 'habis' ? 0 : 1;
        const statusB = statusStok(b.stok) === 'habis' ? 0 : 1;
        if (statusA !== statusB) return statusA - statusB;
        return a.stok - b.stok;
      });
  }, [state.barang]);

  // Tutup panel saat klik di luar atau menekan Escape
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

  const jumlah = daftarBermasalah.length;
  const itemTampil = daftarBermasalah.slice(0, MAKS_TAMPIL);
  const sisaLainnya = Math.max(0, jumlah - MAKS_TAMPIL);

  return (
    <div className={styles.wrapper} ref={wadahRef}>
      <button
        type="button"
        className={styles.bellBtn}
        onClick={() => setTerbuka((prev) => !prev)}
        aria-label={
          jumlah > 0
            ? `Notifikasi stok: ${jumlah} barang perlu perhatian`
            : 'Notifikasi stok: semua stok aman'
        }
        aria-expanded={terbuka}
        aria-haspopup="true"
      >
        <Bell size={19} strokeWidth={2.1} aria-hidden="true" />
        {jumlah > 0 && (
          <span className={`${styles.countBadge} tabular-nums`} aria-hidden="true">
            {jumlah}
          </span>
        )}
      </button>

      {terbuka && (
        <div
          className={styles.panel}
          role="region"
          aria-label="Daftar notifikasi stok menipis"
        >
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>Notifikasi Stok</span>
            {jumlah > 0 && (
              <span className={`${styles.panelCount} tabular-nums`}>
                {jumlah} barang
              </span>
            )}
          </div>

          <div className={styles.panelBody}>
            {jumlah === 0 ? (
              <p className={styles.safeText}>Semua stok aman.</p>
            ) : (
              <>
                <ul className={styles.list}>
                  {itemTampil.map((barang) => {
                    const habis = statusStok(barang.stok) === 'habis';
                    return (
                      <li key={barang.kode} className={styles.item}>
                        <span className={styles.itemName}>{barang.nama}</span>
                        <Badge variant={habis ? 'danger' : 'warning'}>
                          {habis ? 'Habis' : `Sisa ${barang.stok}`}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
                {sisaLainnya > 0 && (
                  <p className={styles.moreText}>+ {sisaLainnya} lainnya</p>
                )}
              </>
            )}
          </div>

          {pengguna?.peran === 'admin' && (
            <div className={styles.panelFooter}>
              <Link
                to="/barang-masuk"
                className={styles.manageLink}
                onClick={() => setTerbuka(false)}
              >
                Catat barang masuk
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

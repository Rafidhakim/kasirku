import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { useKasir } from '../context/KasirContext';
import { Card } from './ui/Card';
import { EmptyState } from './ui/EmptyState';
import { samaDenganHariIni } from '../utils/format';
import { hitungBarangTerlaris } from '../utils/hitung';
import styles from './BarangTerlaris.module.css';

export function BarangTerlaris() {
  const { state } = useKasir();
  const [filterWaktu, setFilterWaktu] = useState('semua');

  const daftarTerlaris = useMemo(() => {
    const transaksiAktif =
      filterWaktu === 'hariIni'
        ? state.transaksi.filter((trx) => samaDenganHariIni(trx.tanggal))
        : state.transaksi;

    return hitungBarangTerlaris(transaksiAktif, 5);
  }, [state.transaksi, filterWaktu]);

  const maksTerjual = daftarTerlaris.length > 0 ? daftarTerlaris[0].terjual : 0;

  return (
    <Card
      title="Barang Terlaris"
      subtitle="Produk dengan jumlah unit terjual tertinggi"
      action={
        <div
          className={styles.segment}
          role="group"
          aria-label="Filter waktu barang terlaris"
        >
          <button
            type="button"
            className={`${styles.segmentOption} ${
              filterWaktu === 'hariIni' ? styles.segmentActive : ''
            }`}
            onClick={() => setFilterWaktu('hariIni')}
            aria-pressed={filterWaktu === 'hariIni'}
          >
            Hari Ini
          </button>
          <button
            type="button"
            className={`${styles.segmentOption} ${
              filterWaktu === 'semua' ? styles.segmentActive : ''
            }`}
            onClick={() => setFilterWaktu('semua')}
            aria-pressed={filterWaktu === 'semua'}
          >
            Semua
          </button>
        </div>
      }
    >
      {daftarTerlaris.length === 0 ? (
        <EmptyState icon={BarChart3} title="Belum ada penjualan." />
      ) : (
        <ol className={styles.list}>
          {daftarTerlaris.map((item, index) => {
            const persenLebar =
              maksTerjual > 0 ? Math.round((item.terjual / maksTerjual) * 100) : 0;

            return (
              <li key={item.kode} className={styles.row}>
                <span className={`${styles.rank} tabular-nums`}>
                  {index + 1}
                </span>
                <div className={styles.info}>
                  <div className={styles.rowHeader}>
                    <span className={styles.name}>{item.nama}</span>
                    <span className={`${styles.sold} tabular-nums`}>
                      {item.terjual} terjual
                    </span>
                  </div>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div
                      className={styles.barFill}
                      style={{ width: `${persenLebar}%` }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { bulanWIB, geserBulan, geserHari, tanggalWIB } from '../../utils/format';
import styles from './PemilihPeriode.module.css';

const DAFTAR_JENIS = [
  { id: 'barang-masuk', label: 'Barang Masuk' },
  { id: 'barang-keluar', label: 'Barang Keluar' },
  { id: 'omset', label: 'Omset' },
  { id: 'keuntungan', label: 'Keuntungan' },
];

export function PemilihPeriode({
  periode,
  onUbahPeriode,
  tanggal,
  onUbahTanggal,
  bulan,
  onUbahBulan,
  jenis,
  onUbahJenis,
  labelPeriode,
}) {
  return (
    <Card>
      <div className={styles.wrapper}>
        <div className={styles.topRow}>
          <div>
            <p className={styles.periodHeading}>
              {labelPeriode || 'Memuat periode...'}
            </p>
            <p className={styles.periodSub}>
              {periode === 'mingguan'
                ? 'Periode mingguan (Senin – Minggu, WIB)'
                : 'Periode bulanan (tanggal 1 s.d. akhir bulan, WIB)'}
            </p>
          </div>

          <div
            className={styles.segment}
            role="group"
            aria-label="Pilih jenis periode laporan"
          >
            <button
              type="button"
              className={`${styles.segmentOption} ${
                periode === 'mingguan' ? styles.segmentActive : ''
              }`}
              onClick={() => onUbahPeriode('mingguan')}
              aria-pressed={periode === 'mingguan'}
            >
              Mingguan
            </button>
            <button
              type="button"
              className={`${styles.segmentOption} ${
                periode === 'bulanan' ? styles.segmentActive : ''
              }`}
              onClick={() => onUbahPeriode('bulanan')}
              aria-pressed={periode === 'bulanan'}
            >
              Bulanan
            </button>
          </div>
        </div>

        <div className={styles.controlsRow}>
          {periode === 'mingguan' ? (
            <div className={styles.dateNav}>
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={() => onUbahTanggal(geserHari(tanggal, -7))}
                aria-label="Minggu sebelumnya"
                title="Minggu sebelumnya"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  if (e.target.value) onUbahTanggal(e.target.value);
                }}
                className={styles.dateInput}
                aria-label="Tanggal acuan mingguan"
              />
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={() => onUbahTanggal(geserHari(tanggal, 7))}
                aria-label="Minggu berikutnya"
                title="Minggu berikutnya"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <Button
                variant="ghost"
                className={styles.todayBtn}
                onClick={() => onUbahTanggal(tanggalWIB())}
              >
                Minggu Ini
              </Button>
            </div>
          ) : (
            <div className={styles.dateNav}>
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={() => onUbahBulan(geserBulan(bulan, -1))}
                aria-label="Bulan sebelumnya"
                title="Bulan sebelumnya"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <input
                type="month"
                value={bulan}
                onChange={(e) => {
                  if (e.target.value) onUbahBulan(e.target.value);
                }}
                className={styles.dateInput}
                aria-label="Bulan acuan"
              />
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={() => onUbahBulan(geserBulan(bulan, 1))}
                aria-label="Bulan berikutnya"
                title="Bulan berikutnya"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <Button
                variant="ghost"
                className={styles.todayBtn}
                onClick={() => onUbahBulan(bulanWIB())}
              >
                Bulan Ini
              </Button>
            </div>
          )}

          <div
            className={styles.segment}
            role="group"
            aria-label="Pilih jenis laporan"
          >
            {DAFTAR_JENIS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.segmentOption} ${
                  jenis === item.id ? styles.segmentActive : ''
                }`}
                onClick={() => onUbahJenis(item.id)}
                aria-pressed={jenis === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

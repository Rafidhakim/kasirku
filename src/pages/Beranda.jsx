import { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Receipt, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { BarangTerlaris } from '../components/BarangTerlaris';
import {
  formatRupiah,
  formatTanggal,
  samaDenganHariIni,
  statusStok,
} from '../utils/format';
import styles from './Beranda.module.css';

// Ilustrasi SVG sederhana buatan sendiri untuk banner Beranda
function IlustrasiKasir() {
  return (
    <svg
      className={styles.illustration}
      viewBox="0 0 220 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ilustrasi mesin kasir KasirKu"
    >
      {/* Latar dekoratif lembut */}
      <circle cx="172" cy="40" r="34" fill="#1B3A78" />
      <circle cx="52" cy="118" r="22" fill="#1B3A78" />

      {/* Badan mesin kasir */}
      <rect
        x="48"
        y="44"
        width="124"
        height="76"
        rx="14"
        fill="#1B3A78"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2"
      />

      {/* Layar monitor kasir */}
      <rect x="62" y="56" width="64" height="36" rx="8" fill="#0B1426" />
      <rect x="70" y="65" width="32" height="5" rx="2.5" fill="#F5B83D" />
      <rect
        x="70"
        y="76"
        width="46"
        height="4"
        rx="2"
        fill="rgba(255,255,255,0.6)"
      />

      {/* Kertas struk keluar di sisi kanan */}
      <path
        d="M136 28C136 24.6863 138.686 22 142 22H162C165.314 22 168 24.6863 168 28V70H136V28Z"
        fill="#FFFFFF"
      />
      <rect x="143" y="33" width="18" height="3.5" rx="1.75" fill="#12295A" />
      <rect x="143" y="42" width="14" height="3" rx="1.5" fill="#5B6785" />
      <rect x="143" y="50" width="18" height="3" rx="1.5" fill="#5B6785" />
      <rect x="143" y="58" width="12" height="3.5" rx="1.75" fill="#1E7A3A" />

      {/* Tombol keypad */}
      <rect x="62" y="100" width="16" height="10" rx="3" fill="rgba(255,255,255,0.25)" />
      <rect x="84" y="100" width="16" height="10" rx="3" fill="rgba(255,255,255,0.25)" />
      <rect x="106" y="100" width="16" height="10" rx="3" fill="rgba(255,255,255,0.25)" />
      <rect x="132" y="96" width="28" height="14" rx="4" fill="#F5B83D" />

      {/* Alas laci kas */}
      <rect x="36" y="120" width="148" height="12" rx="6" fill="#0B1426" />
      <rect x="96" y="124" width="28" height="4" rx="2" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
}

export function Beranda() {
  const { pengguna } = useAuth();
  const { state, muatSemua } = useKasir();
  const [sekarang, setSekarang] = useState(() => new Date());

  // Perbarui jam setiap 1 detik
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSekarang(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (state.memuat) {
    return (
      <Card>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
          Memuat data...
        </p>
      </Card>
    );
  }

  if (state.galat) {
    return (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
          <Alert variant="error">{state.galat}</Alert>
          <Button variant="primary" onClick={muatSemua}>
            Coba lagi
          </Button>
        </div>
      </Card>
    );
  }

  const transaksiHariIni = state.transaksi.filter((trx) =>
    samaDenganHariIni(trx.tanggal, sekarang)
  );
  const jumlahTransaksiHariIni = transaksiHariIni.length;
  const pendapatanHariIni = transaksiHariIni.reduce(
    (total, trx) => total + Number(trx.totalBayar || 0),
    0
  );
  const stokHampirHabis = state.barang.filter(
    (item) => statusStok(item.stok) !== 'tersedia'
  ).length;

  const detik = String(sekarang.getSeconds()).padStart(2, '0');
  const waktuLengkap = `${formatTanggal(sekarang)}.${detik}`;

  return (
    <div className={styles.page}>
      <section className={styles.banner} aria-label="Ringkasan sambutan">
        <div className={styles.bannerText}>
          <p className={styles.clockRow}>
            <Clock size={15} aria-hidden="true" />
            <span className="tabular-nums">{waktuLengkap}</span>
          </p>
          <h2 className={styles.greeting}>Halo, {pengguna?.nama}!</h2>
          <p className={styles.summary}>
            Hari ini terdapat{' '}
            <strong className={styles.highlight}>
              {jumlahTransaksiHariIni} transaksi
            </strong>{' '}
            dengan pendapatan{' '}
            <strong className={`${styles.highlight} tabular-nums`}>
              {formatRupiah(pendapatanHariIni)}
            </strong>
            .
          </p>
        </div>

        <div className={styles.bannerVisual}>
          <IlustrasiKasir />
        </div>
      </section>

      <section className={styles.statsGrid} aria-label="Statistik hari ini">
        <StatCard
          icon={Receipt}
          title="Transaksi Hari Ini"
          value={jumlahTransaksiHariIni}
          description="Total transaksi tercatat hari ini"
          warna="green"
        />
        <StatCard
          icon={AlertTriangle}
          title="Stok Hampir Habis"
          value={stokHampirHabis}
          description={
            stokHampirHabis === 0
              ? 'Semua stok barang aman (> 5)'
              : 'Barang dengan stok ≤ 5 unit'
          }
          warna="red"
        />
        <StatCard
          icon={Wallet}
          title="Pendapatan Hari Ini"
          value={formatRupiah(pendapatanHariIni)}
          description="Total pembayaran masuk hari ini"
          warna="blue"
          isUang
        />
      </section>

      <BarangTerlaris />
    </div>
  );
}

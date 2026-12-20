import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Receipt, Search, Tag, Wallet } from 'lucide-react';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRupiah, formatTanggal, samaDenganHariIni } from '../utils/format';
import styles from './Riwayat.module.css';

// Menghitung total unit barang yang dibeli dalam satu transaksi
function hitungJumlahUnit(items = []) {
  return items.reduce((total, item) => total + Number(item.jumlah || 0), 0);
}

export function Riwayat() {
  const navigate = useNavigate();
  const { state, muatSemua } = useKasir();
  const [filterWaktu, setFilterWaktu] = useState('semua');
  const [kataKunci, setKataKunci] = useState('');

  // Saring transaksi berdasarkan segmen waktu (Hari Ini / Semua) dan pencarian nomor struk
  const transaksiTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();

    return [...state.transaksi]
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
      .filter((trx) => {
        if (filterWaktu === 'hariIni' && !samaDenganHariIni(trx.tanggal)) {
          return false;
        }
        if (query && !trx.nomor.toLowerCase().includes(query)) {
          return false;
        }
        return true;
      });
  }, [state.transaksi, filterWaktu, kataKunci]);

  // Hitung statistik ringkasan dari transaksi yang sedang tampil sesuai filter aktif
  const statistik = useMemo(() => {
    let totalPendapatan = 0;
    let totalDiskon = 0;

    for (let i = 0; i < transaksiTersaring.length; i += 1) {
      const trx = transaksiTersaring[i];
      totalPendapatan += Number(trx.totalBayar || 0);
      const diskonTrx =
        trx.nilaiDiskon !== undefined ? trx.nilaiDiskon : trx.diskon;
      totalDiskon += Number(diskonTrx || 0);
    }

    return {
      jumlahTransaksi: transaksiTersaring.length,
      totalPendapatan,
      totalDiskon,
    };
  }, [transaksiTersaring]);

  const keteranganFilter =
    filterWaktu === 'hariIni'
      ? 'Berdasarkan transaksi hari ini'
      : 'Berdasarkan seluruh riwayat';

  if (state.memuat && state.transaksi.length === 0) {
    return (
      <Card>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
          Memuat data...
        </p>
      </Card>
    );
  }

  if (state.galat && state.transaksi.length === 0) {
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

  return (
    <div className={styles.page}>
      <section className={styles.statsGrid} aria-label="Ringkasan riwayat">
        <StatCard
          icon={Receipt}
          title="Jumlah Transaksi"
          value={statistik.jumlahTransaksi}
          description={keteranganFilter}
          warna="green"
        />
        <StatCard
          icon={Wallet}
          title="Total Pendapatan"
          value={formatRupiah(statistik.totalPendapatan)}
          description="Akumulasi total bayar"
          warna="blue"
          isUang
        />
        <StatCard
          icon={Tag}
          title="Total Diskon"
          value={formatRupiah(statistik.totalDiskon)}
          description="Akumulasi potongan diskon"
          warna="amber"
          isUang
        />
      </section>

      <Card title="Daftar Transaksi">
        <div className={styles.controls}>
          <div
            className={styles.segment}
            role="group"
            aria-label="Filter waktu transaksi"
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

          <div className={styles.searchBox}>
            <Search size={17} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari nomor struk (contoh: TRX-0001)..."
              className={styles.searchInput}
              aria-label="Cari transaksi berdasarkan nomor struk"
            />
          </div>
        </div>

        {state.transaksi.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Belum ada transaksi"
            description="Transaksi yang sudah dibayar akan muncul di sini."
            actions={
              <Button variant="primary" onClick={() => navigate('/kasir')}>
                Buka Kasir
              </Button>
            }
          />
        ) : transaksiTersaring.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Tidak ada transaksi yang cocok."
            description="Coba ubah filter waktu atau kata kunci nomor struk."
          />
        ) : (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>No. Struk</th>
                    <th>Tanggal</th>
                    <th className={styles.colCenter}>Jumlah Barang</th>
                    <th className={styles.colCenter}>Diskon</th>
                    <th className={styles.colRight}>Total Bayar</th>
                    <th className={styles.colAction}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {transaksiTersaring.map((trx) => {
                    const totalUnit = hitungJumlahUnit(trx.items);
                    return (
                      <tr
                        key={trx.nomor}
                        className={styles.clickableRow}
                        onClick={() => navigate(`/struk/${trx.nomor}`)}
                      >
                        <td className={`${styles.nomorCell} tabular-nums`}>
                          {trx.nomor}
                        </td>
                        <td className={styles.tanggalCell}>
                          {formatTanggal(trx.tanggal)}
                        </td>
                        <td className={`${styles.colCenter} tabular-nums`}>
                          {totalUnit} unit
                        </td>
                        <td className={`${styles.colCenter} tabular-nums`}>
                          {trx.persenDiskon > 0 ? `${trx.persenDiskon}%` : '-'}
                        </td>
                        <td className={`${styles.totalCell} angka-uang`}>
                          {formatRupiah(trx.totalBayar)}
                        </td>
                        <td className={styles.colAction}>
                          <Button
                            variant="ghost"
                            className={styles.viewBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/struk/${trx.nomor}`);
                            }}
                            aria-label={`Lihat struk ${trx.nomor}`}
                          >
                            <Eye size={15} aria-hidden="true" />
                            <span>Lihat</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className={styles.tableFooter}>
              Menampilkan {transaksiTersaring.length} dari{' '}
              {state.transaksi.length} transaksi
            </p>
          </>
        )}
      </Card>
    </div>
  );
}

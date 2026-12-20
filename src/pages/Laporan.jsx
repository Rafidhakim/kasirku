import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  Coins,
  Download,
  PackageMinus,
  PackagePlus,
  Percent,
  Receipt,
  Tag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { apiLaporan } from '../api/klien';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { PemilihPeriode } from '../components/laporan/PemilihPeriode';
import { TabelLaporan } from '../components/laporan/TabelLaporan';
import { bulanWIB, formatRupiah, tanggalWIB } from '../utils/format';
import styles from './Laporan.module.css';

function ambilDaftarStat(laporan) {
  if (!laporan) return [];
  const r = laporan.ringkasan;

  if (laporan.jenis === 'barang-masuk') {
    return [
      {
        title: 'Jumlah Catatan',
        value: r.jumlahCatatan,
        icon: ClipboardList,
        warna: 'green',
        description: 'Total catatan restok',
      },
      {
        title: 'Total Unit Masuk',
        value: r.totalUnit,
        icon: PackagePlus,
        warna: 'blue',
        description: 'Akumulasi unit barang masuk',
      },
      {
        title: 'Total Nilai Pembelian',
        value: formatRupiah(r.totalNilai),
        icon: Wallet,
        warna: 'amber',
        description: 'Jumlah × harga beli',
        isUang: true,
      },
    ];
  }

  if (laporan.jenis === 'barang-keluar') {
    return [
      {
        title: 'Jumlah Transaksi',
        value: r.jumlahTransaksi,
        icon: Receipt,
        warna: 'green',
        description: 'Transaksi penjualan tercatat',
      },
      {
        title: 'Total Unit Keluar',
        value: r.totalUnit,
        icon: PackageMinus,
        warna: 'blue',
        description: 'Total unit barang terjual',
      },
      {
        title: 'Penjualan Kotor',
        value: formatRupiah(r.penjualanKotor),
        icon: Wallet,
        warna: 'amber',
        description: 'Subtotal sebelum diskon',
        isUang: true,
      },
    ];
  }

  if (laporan.jenis === 'omset') {
    return [
      {
        title: 'Jumlah Transaksi',
        value: r.jumlahTransaksi,
        icon: Receipt,
        warna: 'green',
        description: 'Transaksi dalam periode',
      },
      {
        title: 'Omset Bersih',
        value: formatRupiah(r.omsetBersih),
        icon: Wallet,
        warna: 'blue',
        description: 'Total bayar setelah diskon',
        isUang: true,
      },
      {
        title: 'Total Diskon',
        value: formatRupiah(r.totalDiskon),
        icon: Tag,
        warna: 'amber',
        description: 'Akumulasi potongan diskon',
        isUang: true,
      },
      {
        title: 'Rata-rata per Transaksi',
        value: formatRupiah(r.rataRataTransaksi),
        icon: TrendingUp,
        warna: 'green',
        description: 'Omset bersih ÷ transaksi',
        isUang: true,
      },
    ];
  }

  const warnaUntung = r.keuntungan >= 0 ? 'green' : 'red';
  return [
    {
      title: 'Omset Bersih',
      value: formatRupiah(r.omsetBersih),
      icon: Wallet,
      warna: 'blue',
      description: 'Total pendapatan bersih',
      isUang: true,
    },
    {
      title: 'HPP (Modal)',
      value: formatRupiah(r.hpp),
      icon: Coins,
      warna: 'amber',
      description: 'Total harga beli barang terjual',
      isUang: true,
    },
    {
      title: 'Keuntungan',
      value: formatRupiah(r.keuntungan),
      icon: TrendingUp,
      warna: warnaUntung,
      description: 'Omset bersih − HPP',
      isUang: true,
    },
    {
      title: 'Margin (%)',
      value: `${r.marginPersen}%`,
      icon: Percent,
      warna: warnaUntung,
      description: 'Persentase laba terhadap omset',
    },
  ];
}

export function Laporan() {
  const [periode, setPeriode] = useState('mingguan');
  const [tanggal, setTanggal] = useState(() => tanggalWIB());
  const [bulan, setBulan] = useState(() => bulanWIB());
  const [jenis, setJenis] = useState('omset');
  const [tab, setTab] = useState('rekap');

  const [laporan, setLaporan] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');

  const [mengunduh, setMengunduh] = useState(false);
  const [pesanUnduh, setPesanUnduh] = useState('');
  const [galatUnduh, setGalatUnduh] = useState('');

  // ID permintaan untuk mencegah balapan respons (abaikan respons lama bila pilihan sudah berubah)
  const idPermintaanRef = useRef(0);
  const timerUnduhRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerUnduhRef.current) {
        window.clearTimeout(timerUnduhRef.current);
      }
    };
  }, []);

  const muatLaporan = useCallback(async () => {
    const idSaatIni = idPermintaanRef.current + 1;
    idPermintaanRef.current = idSaatIni;

    setMemuat(true);
    setGalat('');
    setGalatUnduh('');

    try {
      const data = await apiLaporan.ambil(jenis, { periode, tanggal, bulan });
      if (idPermintaanRef.current !== idSaatIni) return;
      setLaporan(data);
    } catch (err) {
      if (idPermintaanRef.current !== idSaatIni) return;
      setGalat(err.pesan || 'Gagal memuat laporan.');
      setLaporan(null);
    } finally {
      if (idPermintaanRef.current === idSaatIni) {
        setMemuat(false);
      }
    }
  }, [jenis, periode, tanggal, bulan]);

  useEffect(() => {
    muatLaporan();
  }, [muatLaporan]);

  const adaData = Boolean(
    laporan &&
      ((laporan.ringkasan?.jumlahTransaksi ?? 0) > 0 ||
        (laporan.ringkasan?.jumlahCatatan ?? 0) > 0)
  );

  const handleUnduhExcel = async () => {
    if (mengunduh || !adaData) return;
    setMengunduh(true);
    setPesanUnduh('');
    setGalatUnduh('');

    try {
      const { namaBerkas } = await apiLaporan.unduh(jenis, {
        periode,
        tanggal,
        bulan,
      });
      setPesanUnduh(`Berkas ${namaBerkas} berhasil diunduh.`);
      if (timerUnduhRef.current) {
        window.clearTimeout(timerUnduhRef.current);
      }
      timerUnduhRef.current = window.setTimeout(() => {
        setPesanUnduh('');
      }, 5000);
    } catch (err) {
      setGalatUnduh(err.pesan || 'Gagal mengunduh berkas Excel.');
    } finally {
      setMengunduh(false);
    }
  };

  const statList = ambilDaftarStat(laporan);
  const barisTabel =
    laporan && (tab === 'rekap' ? laporan.rekap : laporan.baris);

  return (
    <div className={styles.page}>
      <PemilihPeriode
        periode={periode}
        onUbahPeriode={setPeriode}
        tanggal={tanggal}
        onUbahTanggal={setTanggal}
        bulan={bulan}
        onUbahBulan={setBulan}
        jenis={jenis}
        onUbahJenis={setJenis}
        labelPeriode={laporan?.label}
      />

      {memuat ? (
        <Card>
          <p className={styles.loadingText}>Memuat laporan...</p>
        </Card>
      ) : galat ? (
        <Card>
          <div className={styles.errorWrap}>
            <Alert variant="error">{galat}</Alert>
            <Button variant="primary" onClick={muatLaporan}>
              Coba lagi
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <section
            className={styles.statsGrid}
            aria-label="Ringkasan angka laporan"
          >
            {statList.map((stat) => (
              <StatCard
                key={stat.title}
                icon={stat.icon}
                title={stat.title}
                value={stat.value}
                description={stat.description}
                warna={stat.warna}
                isUang={stat.isUang}
              />
            ))}
          </section>

          <Card
            title="Pratinjau Laporan"
            subtitle={
              laporan
                ? `${laporan.label} (${laporan.dari} s.d. ${laporan.sampai})`
                : undefined
            }
            action={
              <div className={styles.downloadWrap}>
                <Button
                  variant="primary"
                  disabled={mengunduh || !adaData}
                  onClick={handleUnduhExcel}
                  aria-label="Unduh laporan dalam format Excel"
                >
                  <Download size={17} aria-hidden="true" />
                  <span>
                    {mengunduh ? 'Menyiapkan berkas...' : 'Unduh Excel'}
                  </span>
                </Button>
                {!adaData && (
                  <span className={styles.downloadHint}>
                    Tidak ada data untuk diunduh.
                  </span>
                )}
              </div>
            }
          >
            <div className={styles.previewControls}>
              <div
                className={styles.segment}
                role="group"
                aria-label="Pilih tampilan Rekap atau Detail"
              >
                <button
                  type="button"
                  className={`${styles.segmentOption} ${
                    tab === 'rekap' ? styles.segmentActive : ''
                  }`}
                  onClick={() => setTab('rekap')}
                  aria-pressed={tab === 'rekap'}
                >
                  Rekap
                </button>
                <button
                  type="button"
                  className={`${styles.segmentOption} ${
                    tab === 'detail' ? styles.segmentActive : ''
                  }`}
                  onClick={() => setTab('detail')}
                  aria-pressed={tab === 'detail'}
                >
                  Detail
                </button>
              </div>
            </div>

            {pesanUnduh && (
              <Alert variant="success" className={styles.alertSpace}>
                {pesanUnduh}
              </Alert>
            )}

            {galatUnduh && (
              <Alert variant="error" className={styles.alertSpace}>
                {galatUnduh}
              </Alert>
            )}

            <TabelLaporan
              jenis={laporan.jenis}
              tab={tab}
              rows={barisTabel || []}
            />
          </Card>
        </>
      )}
    </div>
  );
}

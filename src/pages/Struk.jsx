import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileX, History, Plus, Printer } from 'lucide-react';
import { apiTransaksi } from '../api/klien';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { EmptyState } from '../components/ui/EmptyState';
import { StrukView } from '../components/StrukView';
import styles from './Struk.module.css';

export function Struk() {
  const { nomor } = useParams();
  const navigate = useNavigate();
  const { state } = useKasir();

  const dariState = state.transaksi.find((trx) => trx.nomor === nomor) || null;
  const [transaksiApi, setTransaksiApi] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [tidakDitemukan, setTidakDitemukan] = useState(false);
  const [galat, setGalat] = useState('');

  const ambilDetail = useCallback(async () => {
    setMemuat(true);
    setTidakDitemukan(false);
    setGalat('');
    try {
      const data = await apiTransaksi.detail(nomor);
      setTransaksiApi(data);
    } catch (err) {
      if (err.status === 404) {
        setTidakDitemukan(true);
      } else {
        setGalat(err.pesan || 'Gagal memuat struk.');
      }
    } finally {
      setMemuat(false);
    }
  }, [nomor]);

  // Jika struk belum ada di state (misalnya saat buka URL langsung atau refresh), ambil dari API
  useEffect(() => {
    if (dariState) {
      setTransaksiApi(null);
      setTidakDitemukan(false);
      setGalat('');
      return;
    }
    ambilDetail();
  }, [dariState, ambilDetail]);

  const transaksi = dariState || transaksiApi;

  if (memuat) {
    return (
      <Card>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
          Memuat data...
        </p>
      </Card>
    );
  }

  if (galat) {
    return (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
          <Alert variant="error">{galat}</Alert>
          <Button variant="primary" onClick={ambilDetail}>
            Coba lagi
          </Button>
        </div>
      </Card>
    );
  }

  if (tidakDitemukan || !transaksi) {
    return (
      <Card>
        <EmptyState
          icon={FileX}
          title="Struk tidak ditemukan"
          description={`Nomor struk ${nomor} tidak ada di riwayat.`}
          actions={
            <>
              <Button variant="primary" onClick={() => navigate('/kasir')}>
                Ke Kasir
              </Button>
              <Button variant="ghost" onClick={() => navigate('/riwayat')}>
                Lihat Riwayat
              </Button>
            </>
          }
        />
      </Card>
    );
  }

  return (
    <div className={styles.page}>
      <StrukView transaksi={transaksi} />

      <div className={`${styles.actions} no-print`}>
        <Button
          variant="primary"
          onClick={() => window.print()}
          aria-label="Cetak struk transaksi"
        >
          <Printer size={17} aria-hidden="true" />
          <span>Cetak Struk</span>
        </Button>

        <Button
          variant="ghost"
          onClick={() => navigate('/kasir')}
          aria-label="Buat transaksi baru di Kasir"
        >
          <Plus size={17} aria-hidden="true" />
          <span>Transaksi Baru</span>
        </Button>

        <Button
          variant="ghost"
          onClick={() => navigate('/riwayat')}
          aria-label="Lihat riwayat transaksi"
        >
          <History size={17} aria-hidden="true" />
          <span>Lihat Riwayat</span>
        </Button>
      </div>
    </div>
  );
}

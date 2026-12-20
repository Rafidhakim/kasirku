import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { FormBarang } from '../components/FormBarang';
import { formatRupiah, statusStok } from '../utils/format';
import styles from './DaftarBarang.module.css';

const FILTER_STATUS = [
  { id: 'semua', label: 'Semua' },
  { id: 'tersedia', label: 'Tersedia' },
  { id: 'hampir', label: 'Hampir habis' },
  { id: 'habis', label: 'Habis' },
];

function ambilBadgeStatus(stok) {
  const status = statusStok(stok);
  if (status === 'habis') {
    return { variant: 'danger', label: 'Habis' };
  }
  if (status === 'hampir') {
    return { variant: 'warning', label: 'Hampir habis' };
  }
  return { variant: 'success', label: 'Tersedia' };
}

export function DaftarBarang() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, muatBarang, muatSemua, tambahBarang, ubahBarang, hapusBarang } =
    useKasir();
  const [kataKunci, setKataKunci] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');

  const [modalFormBuka, setModalFormBuka] = useState(false);
  const [barangDiedit, setBarangDiedit] = useState(null);
  const [barcodeAwalModal, setBarcodeAwalModal] = useState('');
  const [barangDihapus, setBarangDihapus] = useState(null);

  // Muat ulang data barang dari server saat halaman Daftar Barang dibuka
  useEffect(() => {
    muatBarang();
  }, [muatBarang]);

  // Jika dibuka dari Barang Masuk dengan ?tambahBarcode=..., buka modal Tambah Barang dengan barcode terisi
  useEffect(() => {
    const barcodeQuery = searchParams.get('tambahBarcode');
    if (barcodeQuery) {
      setBarangDiedit(null);
      setBarcodeAwalModal(barcodeQuery.trim());
      setModalFormBuka(true);
    }
  }, [searchParams]);

  const statistik = useMemo(() => {
    let hampir = 0;
    let habis = 0;
    for (let i = 0; i < state.barang.length; i += 1) {
      const status = statusStok(state.barang[i].stok);
      if (status === 'hampir') hampir += 1;
      if (status === 'habis') habis += 1;
    }
    return {
      jenis: state.barang.length,
      hampir,
      habis,
    };
  }, [state.barang]);

  const barangTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();

    return [...state.barang]
      .filter((barang) => {
        if (filterStatus !== 'semua' && statusStok(barang.stok) !== filterStatus) {
          return false;
        }
        if (
          query &&
          !barang.nama.toLowerCase().includes(query) &&
          !barang.kode.toLowerCase().includes(query) &&
          !(barang.barcode && barang.barcode.toLowerCase().includes(query))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }));
  }, [state.barang, kataKunci, filterStatus]);

  const bukaModalTambah = () => {
    setBarangDiedit(null);
    setBarcodeAwalModal('');
    setModalFormBuka(true);
  };

  const bukaModalUbah = (barang) => {
    setBarangDiedit(barang);
    setBarcodeAwalModal('');
    setModalFormBuka(true);
  };

  const tutupModalForm = () => {
    setModalFormBuka(false);
    setBarangDiedit(null);
    setBarcodeAwalModal('');
    if (searchParams.has('tambahBarcode')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('tambahBarcode');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleSimpanForm = async (dataInput) => {
    const hasil = barangDiedit
      ? await ubahBarang(barangDiedit.kode, dataInput)
      : await tambahBarang(dataInput);

    if (hasil.ok) {
      tutupModalForm();
    }
    return hasil;
  };

  const handleKonfirmasiHapus = async () => {
    if (barangDihapus) {
      await hapusBarang(barangDihapus.kode);
      setBarangDihapus(null);
    }
  };

  if (state.memuat && state.barang.length === 0) {
    return (
      <Card>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
          Memuat data...
        </p>
      </Card>
    );
  }

  if (state.galat && state.barang.length === 0) {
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
      <section className={styles.statsGrid} aria-label="Ringkasan stok barang">
        <StatCard
          icon={Package}
          title="Jenis Barang"
          value={statistik.jenis}
          description="Total produk terdaftar"
          warna="blue"
        />
        <StatCard
          icon={AlertTriangle}
          title="Stok Hampir Habis"
          value={statistik.hampir}
          description="Barang dengan stok 1–5 unit"
          warna="amber"
        />
        <StatCard
          icon={XCircle}
          title="Stok Habis"
          value={statistik.habis}
          description="Barang dengan stok 0 unit"
          warna="red"
        />
      </section>

      <Card
        title="Daftar Barang"
        action={
          <Button
            variant="primary"
            onClick={bukaModalTambah}
            aria-label="Tambah barang baru"
          >
            <Plus size={17} aria-hidden="true" />
            <span>Tambah Barang</span>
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
              placeholder="Cari nama atau kode barang..."
              className={styles.searchInput}
              aria-label="Cari barang berdasarkan nama atau kode"
            />
          </div>

          <div
            className={styles.segment}
            role="group"
            aria-label="Filter status stok barang"
          >
            {FILTER_STATUS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`${styles.segmentOption} ${
                  filterStatus === item.id ? styles.segmentActive : ''
                }`}
                onClick={() => setFilterStatus(item.id)}
                aria-pressed={filterStatus === item.id}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {barangTersaring.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Barang tidak ditemukan."
            description="Coba ubah kata kunci pencarian atau pilih filter status lainnya."
          />
        ) : (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Barcode</th>
                    <th>Nama</th>
                    <th className={styles.colRight}>Harga Beli</th>
                    <th className={styles.colRight}>Harga Jual</th>
                    <th className={styles.colRight}>Stok</th>
                    <th className={styles.colCenter}>Status</th>
                    <th className={styles.colAction}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {barangTersaring.map((barang) => {
                    const badge = ambilBadgeStatus(barang.stok);
                    return (
                      <tr key={barang.kode}>
                        <td className={`${styles.kodeCell} tabular-nums`}>
                          {barang.kode}
                        </td>
                        <td className={`${styles.kodeCell} tabular-nums`}>
                          {barang.barcode || '-'}
                        </td>
                        <td className={styles.namaCell}>{barang.nama}</td>
                        <td className="angka-uang">
                          {barang.hargaBeli !== undefined
                            ? formatRupiah(barang.hargaBeli)
                            : '-'}
                        </td>
                        <td className="angka-uang">
                          {formatRupiah(barang.harga)}
                        </td>
                        <td className="angka-uang">{barang.stok}</td>
                        <td className={styles.colCenter}>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className={styles.colAction}>
                          <div className={styles.actionGroup}>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              onClick={() =>
                                navigate(
                                  `/barang-masuk?kode=${encodeURIComponent(
                                    barang.kode
                                  )}`
                                )
                              }
                              aria-label={`Catat barang masuk ${barang.nama}`}
                              title={`Catat barang masuk ${barang.nama}`}
                            >
                              <PackagePlus size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={styles.iconBtn}
                              onClick={() => bukaModalUbah(barang)}
                              aria-label={`Ubah ${barang.nama}`}
                              title={`Ubah ${barang.nama}`}
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={`${styles.iconBtn} ${styles.deleteBtn}`}
                              onClick={() => setBarangDihapus(barang)}
                              aria-label={`Hapus ${barang.nama}`}
                              title={`Hapus ${barang.nama}`}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className={styles.tableFooter}>
              Menampilkan {barangTersaring.length} dari {state.barang.length}{' '}
              barang
            </p>
          </>
        )}
      </Card>

      <Modal
        isOpen={modalFormBuka}
        title={barangDiedit ? 'Ubah Barang' : 'Tambah Barang'}
        onCancel={tutupModalForm}
      >
        <FormBarang
          key={barangDiedit ? barangDiedit.kode : `baru-${barcodeAwalModal}`}
          dataAwal={barangDiedit}
          barcodeAwal={barcodeAwalModal}
          onSubmit={handleSimpanForm}
          onCancel={tutupModalForm}
        />
      </Modal>

      <Modal
        isOpen={Boolean(barangDihapus)}
        title="Hapus Barang?"
        message={
          barangDihapus
            ? `Hapus ${barangDihapus.nama}? Tindakan ini tidak mengubah riwayat transaksi.`
            : ''
        }
        cancelLabel="Batal"
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        onCancel={() => setBarangDihapus(null)}
        onConfirm={handleKonfirmasiHapus}
      />
    </div>
  );
}

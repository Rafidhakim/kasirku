import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { apiBarang } from '../api/klien';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { ScannerInput } from '../components/ScannerInput';
import { KartuBarang } from '../components/KartuBarang';
import { TabelKeranjang } from '../components/TabelKeranjang';
import { RingkasanBayar } from '../components/RingkasanBayar';
import styles from './Kasir.module.css';

export function Kasir() {
  const { state, dispatch, muatBarang, muatSemua, prosesBayar } = useKasir();
  const [kataKunci, setKataKunci] = useState('');

  // Ref keranjang selalu terbaru agar pemindaian barcode beruntun membaca kuantitas akurat
  const keranjangRef = useRef(state.keranjang);
  useEffect(() => {
    keranjangRef.current = state.keranjang;
  }, [state.keranjang]);

  // Muat ulang daftar barang setiap kali halaman Kasir dibuka agar stok selalu terbaru
  useEffect(() => {
    muatBarang();
  }, [muatBarang]);

  // Peta jumlah item di keranjang per kode agar KartuBarang cepat membacanya
  const jumlahPerKode = useMemo(() => {
    const peta = {};
    for (let i = 0; i < state.keranjang.length; i += 1) {
      const item = state.keranjang[i];
      peta[item.kode] = item.jumlah;
    }
    return peta;
  }, [state.keranjang]);

  // Filter barang berdasarkan nama, kode, atau barcode (tidak sensitif huruf besar/kecil)
  const barangTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    if (!query) {
      return state.barang;
    }
    return state.barang.filter(
      (barang) =>
        barang.nama.toLowerCase().includes(query) ||
        barang.kode.toLowerCase().includes(query) ||
        (barang.barcode && barang.barcode.toLowerCase().includes(query))
    );
  }, [state.barang, kataKunci]);

  const handleTambahBarang = (kode) => {
    dispatch({ type: 'TAMBAH_KE_KERANJANG', payload: { kode, jumlah: 1 } });
  };

  const handleUbahJumlah = (kode, jumlah) => {
    dispatch({ type: 'UBAH_JUMLAH', payload: { kode, jumlah } });
  };

  const handleHapusItem = (kode) => {
    dispatch({ type: 'HAPUS_ITEM', payload: { kode } });
  };

  const handleKosongkanKeranjang = () => {
    dispatch({ type: 'KOSONGKAN_KERANJANG' });
  };

  // Menangani hasil pemindaian barcode dari scanner USB HID di halaman Kasir
  const handlePindaiBarcode = useCallback(
    async (barcode) => {
      try {
        const barang = await apiBarang.cariByBarcode(barcode);
        if (barang.stok <= 0) {
          return {
            status: 'peringatan',
            pesan: `Stok ${barang.nama} habis.`,
          };
        }

        const itemDiKeranjang = keranjangRef.current.find(
          (item) => item.kode === barang.kode
        );
        const jumlahSaatIni = itemDiKeranjang ? itemDiKeranjang.jumlah : 0;

        if (jumlahSaatIni >= barang.stok) {
          return {
            status: 'peringatan',
            pesan: `Stok ${barang.nama} tidak cukup. Tersedia: ${barang.stok}.`,
          };
        }

        dispatch({
          type: 'TAMBAH_KE_KERANJANG',
          payload: { kode: barang.kode, jumlah: 1 },
        });

        return {
          status: 'sukses',
          pesan: `${barang.nama} ditambahkan ke keranjang (×${jumlahSaatIni + 1}).`,
        };
      } catch (err) {
        if (err.status === 404) {
          return {
            status: 'tidak_ditemukan',
            pesan: `Barcode belum terdaftar: ${barcode}`,
          };
        }
        return {
          status: 'peringatan',
          pesan: err.pesan || 'Gagal memeriksa barcode.',
        };
      }
    },
    [dispatch]
  );

  if (state.memuat && state.barang.length === 0) {
    return (
      <Card>
        <p
          style={{
            color: 'var(--text-muted)',
            textAlign: 'center',
            padding: '24px 0',
          }}
        >
          Memuat data...
        </p>
      </Card>
    );
  }

  if (state.galat && state.barang.length === 0) {
    return (
      <Card>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            alignItems: 'flex-start',
          }}
        >
          <Alert variant="error">{state.galat}</Alert>
          <Button variant="primary" onClick={muatSemua}>
            Coba lagi
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className={styles.layout}>
      <div className={styles.leftColumn}>
        <Card title="Pilih Barang">
          <ScannerInput
            inputId="scanner-kasir"
            label="Pindai Barcode Produk"
            placeholder="Arahkan scanner ke kemasan produk..."
            onPindai={handlePindaiBarcode}
            autoFocus
          />

          <div className={styles.searchBox}>
            <Search
              size={18}
              className={styles.searchIcon}
              aria-hidden="true"
            />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari manual nama, kode, atau barcode..."
              className={styles.searchInput}
              aria-label="Cari barang berdasarkan nama, kode, atau barcode"
            />
          </div>

          {barangTersaring.length === 0 ? (
            <p className={styles.notFound}>Barang tidak ditemukan.</p>
          ) : (
            <div className={styles.productGrid}>
              {barangTersaring.map((barang) => (
                <KartuBarang
                  key={barang.kode}
                  barang={barang}
                  jumlahDiKeranjang={jumlahPerKode[barang.kode] || 0}
                  onTambah={handleTambahBarang}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className={styles.rightColumn}>
        <Card title="Keranjang" className={styles.cartCard}>
          <div className={styles.cartBody}>
            <TabelKeranjang
              keranjang={state.keranjang}
              barangList={state.barang}
              onUbahJumlah={handleUbahJumlah}
              onHapusItem={handleHapusItem}
              onKosongkan={handleKosongkanKeranjang}
            />
            <RingkasanBayar
              keranjang={state.keranjang}
              onProsesBayar={prosesBayar}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardList, PackagePlus, Search, Wallet } from 'lucide-react';
import { apiBarangMasuk } from '../api/klien';
import { useKasir } from '../context/KasirContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { FormBarangMasuk } from '../components/FormBarangMasuk';
import {
  awalBulanWIB,
  formatRupiah,
  formatTanggalPendek,
  tanggalWIB,
} from '../utils/format';
import styles from './BarangMasuk.module.css';

export function BarangMasuk() {
  const [searchParams] = useSearchParams();
  const kodeAwal = searchParams.get('kode') || '';

  const { state, muatBarang } = useKasir();
  const [periode, setPeriode] = useState('bulanIni'); // 'bulanIni' | 'semua'
  const [kataKunci, setKataKunci] = useState('');
  const [riwayat, setRiwayat] = useState([]);
  const [memuatRiwayat, setMemuatRiwayat] = useState(true);
  const [galatRiwayat, setGalatRiwayat] = useState('');

  // Muat daftar barang terbaru saat halaman dibuka
  useEffect(() => {
    muatBarang();
  }, [muatBarang]);

  const muatRiwayat = useCallback(async () => {
    setMemuatRiwayat(true);
    setGalatRiwayat('');
    try {
      const params =
        periode === 'bulanIni'
          ? { dari: awalBulanWIB(), sampai: tanggalWIB() }
          : {};
      const data = await apiBarangMasuk.daftar(params);
      setRiwayat(Array.isArray(data) ? data : []);
    } catch (err) {
      setGalatRiwayat(err.pesan || 'Gagal memuat riwayat barang masuk.');
    } finally {
      setMemuatRiwayat(false);
    }
  }, [periode]);

  useEffect(() => {
    muatRiwayat();
  }, [muatRiwayat]);

  const handleBerhasilCatat = async () => {
    await Promise.all([muatBarang(), muatRiwayat()]);
  };

  // Pencarian sisi klien berdasarkan nama atau kode barang
  const catatanTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    if (!query) {
      return riwayat;
    }
    return riwayat.filter(
      (item) =>
        item.nama.toLowerCase().includes(query) ||
        item.kode.toLowerCase().includes(query)
    );
  }, [riwayat, kataKunci]);

  // Statistik dihitung dari catatan yang sedang ditampilkan
  const statistik = useMemo(() => {
    let totalUnit = 0;
    let totalNilai = 0;

    for (let i = 0; i < catatanTersaring.length; i += 1) {
      const row = catatanTersaring[i];
      totalUnit += Number(row.jumlah || 0);
      totalNilai += Number(row.jumlah || 0) * Number(row.hargaBeli || 0);
    }

    return {
      jumlahCatatan: catatanTersaring.length,
      totalUnit,
      totalNilai,
    };
  }, [catatanTersaring]);

  const pencarianAktif = kataKunci.trim().length > 0;

  return (
    <div className={styles.layout}>
      <div className={styles.leftColumn}>
        <Card title="Catat Barang Masuk">
          <FormBarangMasuk
            barangList={state.barang}
            kodeAwal={kodeAwal}
            onBerhasil={handleBerhasilCatat}
          />
        </Card>
      </div>

      <div className={styles.rightColumn}>
        <section
          className={styles.statsGrid}
          aria-label="Ringkasan barang masuk"
        >
          <StatCard
            icon={ClipboardList}
            title="Jumlah Catatan"
            value={statistik.jumlahCatatan}
            description={
              periode === 'bulanIni' ? 'Catatan bulan ini' : 'Seluruh catatan'
            }
            warna="green"
          />
          <StatCard
            icon={PackagePlus}
            title="Total Unit Masuk"
            value={statistik.totalUnit}
            description="Akumulasi unit restok"
            warna="blue"
          />
          <StatCard
            icon={Wallet}
            title="Total Nilai Pembelian"
            value={formatRupiah(statistik.totalNilai)}
            description="Jumlah × harga beli"
            warna="amber"
            isUang
          />
        </section>

        <Card title="Riwayat Barang Masuk">
          <div className={styles.controls}>
            <div
              className={styles.segment}
              role="group"
              aria-label="Filter periode barang masuk"
            >
              <button
                type="button"
                className={`${styles.segmentOption} ${
                  periode === 'bulanIni' ? styles.segmentActive : ''
                }`}
                onClick={() => setPeriode('bulanIni')}
                aria-pressed={periode === 'bulanIni'}
              >
                Bulan Ini
              </button>
              <button
                type="button"
                className={`${styles.segmentOption} ${
                  periode === 'semua' ? styles.segmentActive : ''
                }`}
                onClick={() => setPeriode('semua')}
                aria-pressed={periode === 'semua'}
              >
                Semua
              </button>
            </div>

            <div className={styles.searchBox}>
              <Search
                size={17}
                className={styles.searchIcon}
                aria-hidden="true"
              />
              <input
                type="search"
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                placeholder="Cari nama atau kode barang..."
                className={styles.searchInput}
                aria-label="Cari catatan berdasarkan nama atau kode barang"
              />
            </div>
          </div>

          {memuatRiwayat ? (
            <p className={styles.loadingText}>Memuat data...</p>
          ) : galatRiwayat ? (
            <div className={styles.errorWrap}>
              <Alert variant="error">{galatRiwayat}</Alert>
              <Button variant="primary" onClick={muatRiwayat}>
                Coba lagi
              </Button>
            </div>
          ) : riwayat.length === 0 ? (
            <EmptyState
              icon={PackagePlus}
              title="Belum ada barang masuk"
              description="Catatan barang masuk akan muncul di sini."
            />
          ) : catatanTersaring.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Tidak ada catatan yang cocok."
              description="Coba ubah kata kunci pencarian atau pilih periode lainnya."
            />
          ) : (
            <>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Barang</th>
                      <th className={styles.colRight}>Jumlah</th>
                      <th className={styles.colRight}>Harga Beli</th>
                      <th className={styles.colRight}>Total Nilai</th>
                      <th>Catatan</th>
                      <th>Petugas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catatanTersaring.map((row) => {
                      const totalNilai =
                        Number(row.jumlah || 0) * Number(row.hargaBeli || 0);
                      return (
                        <tr key={row.id}>
                          <td className={`${styles.tanggalCell} tabular-nums`}>
                            {formatTanggalPendek(row.tanggal)}
                          </td>
                          <td>
                            <div className={styles.barangCell}>
                              <span className={styles.barangNama}>
                                {row.nama}
                              </span>
                              <span className={styles.barangKode}>
                                {row.kode}
                              </span>
                            </div>
                          </td>
                          <td className="angka-uang">{row.jumlah}</td>
                          <td className="angka-uang">
                            {formatRupiah(row.hargaBeli)}
                          </td>
                          <td className={`${styles.totalCell} angka-uang`}>
                            {formatRupiah(totalNilai)}
                          </td>
                          <td className={styles.catatanCell}>
                            {row.catatan || '-'}
                          </td>
                          <td className={styles.petugasCell}>
                            {row.pencatat || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {pencarianAktif && (
                <p className={styles.tableFooter}>
                  Menampilkan {catatanTersaring.length} dari {riwayat.length}{' '}
                  catatan
                </p>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

import { FileSpreadsheet } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';
import { formatRupiah, formatTanggalPendek } from '../../utils/format';
import styles from './TabelLaporan.module.css';

const MAKS_BARIS_TAMPIL = 200;

const KOLOM_TABEL = {
  'barang-masuk': {
    rekap: [
      { key: 'kode', label: 'Kode' },
      { key: 'nama', label: 'Nama Barang', bold: true },
      { key: 'totalJumlah', label: 'Total Jumlah', tipe: 'angka' },
      { key: 'totalNilai', label: 'Total Nilai', tipe: 'rupiah', bold: true },
      { key: 'rataHargaBeli', label: 'Rata-rata Harga Beli', tipe: 'rupiah' },
    ],
    detail: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'kode', label: 'Kode' },
      { key: 'nama', label: 'Nama Barang', bold: true },
      { key: 'jumlah', label: 'Jumlah', tipe: 'angka' },
      { key: 'hargaBeli', label: 'Harga Beli', tipe: 'rupiah' },
      { key: 'totalNilai', label: 'Total Nilai', tipe: 'rupiah', bold: true },
      { key: 'catatan', label: 'Catatan', muted: true },
      { key: 'pencatat', label: 'Petugas', muted: true },
    ],
  },
  'barang-keluar': {
    rekap: [
      { key: 'kode', label: 'Kode' },
      { key: 'nama', label: 'Nama Barang', bold: true },
      { key: 'totalJumlah', label: 'Total Jumlah', tipe: 'angka' },
      { key: 'totalPenjualan', label: 'Total Penjualan', tipe: 'rupiah', bold: true },
    ],
    detail: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'jam', label: 'Jam', tipe: 'jam' },
      { key: 'nomor', label: 'No. Struk', bold: true },
      { key: 'kode', label: 'Kode' },
      { key: 'nama', label: 'Nama Barang' },
      { key: 'jumlah', label: 'Jumlah', tipe: 'angka' },
      { key: 'hargaSatuan', label: 'Harga Satuan', tipe: 'rupiah' },
      { key: 'subtotal', label: 'Subtotal', tipe: 'rupiah', bold: true },
    ],
  },
  omset: {
    rekap: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'jumlahTransaksi', label: 'Jumlah Transaksi', tipe: 'angka' },
      { key: 'penjualanKotor', label: 'Penjualan Kotor', tipe: 'rupiah' },
      { key: 'totalDiskon', label: 'Total Diskon', tipe: 'rupiah' },
      { key: 'omsetBersih', label: 'Omset Bersih', tipe: 'rupiah', bold: true },
    ],
    detail: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'jam', label: 'Jam', tipe: 'jam' },
      { key: 'nomor', label: 'No. Struk', bold: true },
      { key: 'kasir', label: 'Kasir' },
      { key: 'penjualanKotor', label: 'Penjualan Kotor', tipe: 'rupiah' },
      { key: 'persenDiskon', label: 'Diskon (%)', tipe: 'persenBulat' },
      { key: 'nilaiDiskon', label: 'Nilai Diskon', tipe: 'rupiah' },
      { key: 'omsetBersih', label: 'Omset Bersih', tipe: 'rupiah', bold: true },
    ],
  },
  keuntungan: {
    rekap: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'jumlahTransaksi', label: 'Jumlah Transaksi', tipe: 'angka' },
      { key: 'omsetBersih', label: 'Omset Bersih', tipe: 'rupiah' },
      { key: 'hpp', label: 'HPP (Modal)', tipe: 'rupiah' },
      { key: 'keuntungan', label: 'Keuntungan', tipe: 'rupiah', bold: true },
      { key: 'marginPersen', label: 'Margin (%)', tipe: 'persen' },
    ],
    detail: [
      { key: 'tanggal', label: 'Tanggal', tipe: 'tanggal' },
      { key: 'jam', label: 'Jam', tipe: 'jam' },
      { key: 'nomor', label: 'No. Struk', bold: true },
      { key: 'omsetBersih', label: 'Omset Bersih', tipe: 'rupiah' },
      { key: 'hpp', label: 'HPP (Modal)', tipe: 'rupiah' },
      { key: 'keuntungan', label: 'Keuntungan', tipe: 'rupiah', bold: true },
    ],
  },
};

function formatSel(nilai, kolom) {
  if (kolom.tipe === 'rupiah') return formatRupiah(nilai);
  if (kolom.tipe === 'tanggal') return formatTanggalPendek(nilai);
  if (kolom.tipe === 'persen') return `${Number(nilai || 0)}%`;
  if (kolom.tipe === 'persenBulat') return Number(nilai || 0) > 0 ? `${nilai}%` : '-';
  if (kolom.tipe === 'angka') return Number(nilai || 0);
  return nilai === '' || nilai === null || nilai === undefined ? '-' : nilai;
}

export function TabelLaporan({ jenis, tab, rows = [] }) {
  const kolomList = KOLOM_TABEL[jenis]?.[tab] || [];

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={FileSpreadsheet}
        title="Tidak ada data pada periode ini."
        description="Pilih minggu atau bulan lain untuk melihat laporan."
      />
    );
  }

  const terpotong = rows.length > MAKS_BARIS_TAMPIL;
  const barisTampil = terpotong ? rows.slice(0, MAKS_BARIS_TAMPIL) : rows;

  return (
    <div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {kolomList.map((kol) => {
                const rataKanan =
                  kol.tipe === 'rupiah' ||
                  kol.tipe === 'angka' ||
                  kol.tipe === 'persen' ||
                  kol.tipe === 'persenBulat';
                return (
                  <th
                    key={kol.key}
                    className={rataKanan ? styles.colRight : undefined}
                  >
                    {kol.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {barisTampil.map((row, idx) => (
              <tr key={`${row.nomor || row.kode || row.tanggal || idx}-${idx}`}>
                {kolomList.map((kol) => {
                  const rataKanan =
                    kol.tipe === 'rupiah' ||
                    kol.tipe === 'angka' ||
                    kol.tipe === 'persen' ||
                    kol.tipe === 'persenBulat';
                  const kelas = [
                    rataKanan ? 'angka-uang' : '',
                    kol.tipe === 'tanggal' || kol.tipe === 'jam'
                      ? `${styles.nowrap} tabular-nums`
                      : '',
                    kol.bold ? styles.bold : '',
                    kol.muted ? styles.muted : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <td key={kol.key} className={kelas}>
                      {formatSel(row[kol.key], kol)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {terpotong && (
        <p className={styles.truncatedNote}>
          Menampilkan {MAKS_BARIS_TAMPIL} dari {rows.length} baris. Berkas Excel
          memuat semua baris.
        </p>
      )}
    </div>
  );
}

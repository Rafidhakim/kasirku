import {
  ALAMAT_TOKO,
  NAMA_TOKO,
  NOMOR_TELEPON_TOKO,
} from '../config';
import { formatRupiah, formatTanggal } from '../utils/format';
import styles from './StrukView.module.css';

/**
 * Menampilkan kartu struk belanja dari objek transaksi yang sudah tersimpan.
 * Seluruh angka diambil langsung dari objek transaksi agar tidak berubah bila harga barang diubah.
 */
export function StrukView({ transaksi }) {
  if (!transaksi) {
    return null;
  }

  const nilaiDiskon =
    transaksi.nilaiDiskon !== undefined
      ? transaksi.nilaiDiskon
      : Number(transaksi.diskon || 0);
  const namaKasir = transaksi.kasir || '-';

  return (
    <article
      className={`${styles.paper} struk-cetak`}
      aria-label={`Struk transaksi ${transaksi.nomor}`}
    >
      <div className={styles.storeInfo}>
        <h2 className={styles.storeName}>{NAMA_TOKO}</h2>
        <p className={styles.storeMeta}>{ALAMAT_TOKO}</p>
        <p className={styles.storeMeta}>{NOMOR_TELEPON_TOKO}</p>
      </div>

      <hr className={styles.divider} />

      <div className={styles.section}>
        <div className={styles.row}>
          <span className={styles.label}>No. Struk</span>
          <span className={`${styles.value} tabular-nums`}>
            {transaksi.nomor}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Tanggal</span>
          <span className={`${styles.value} tabular-nums`}>
            {formatTanggal(transaksi.tanggal)}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Kasir</span>
          <span className={styles.value}>{namaKasir}</span>
        </div>
      </div>

      <hr className={styles.divider} />

      <ul className={styles.itemList}>
        {transaksi.items.map((item) => (
          <li key={item.kode} className={styles.itemRow}>
            <p className={styles.itemName}>{item.nama}</p>
            <div className={styles.row}>
              <span className={`${styles.itemDetail} tabular-nums`}>
                {item.jumlah} x {formatRupiah(item.hargaSatuan)}
              </span>
              <span className="angka-uang">{formatRupiah(item.subtotal)}</span>
            </div>
          </li>
        ))}
      </ul>

      <hr className={styles.divider} />

      <div className={styles.section}>
        <div className={styles.row}>
          <span className={styles.label}>Total</span>
          <span className="angka-uang">{formatRupiah(transaksi.total)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>
            Diskon ({transaksi.persenDiskon}%)
          </span>
          <span className="angka-uang">-{formatRupiah(nilaiDiskon)}</span>
        </div>
        <div className={`${styles.row} ${styles.totalPayRow}`}>
          <span>Total Bayar</span>
          <span className="angka-uang">
            {formatRupiah(transaksi.totalBayar)}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Tunai</span>
          <span className="angka-uang">
            {formatRupiah(transaksi.uangDibayar)}
          </span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Kembalian</span>
          <span className="angka-uang">
            {formatRupiah(transaksi.kembalian)}
          </span>
        </div>
      </div>

      <hr className={styles.divider} />

      <div className={styles.footer}>
        <p className={styles.thanks}>Terima kasih atas kunjungan Anda!</p>
        <p className={styles.note}>
          Barang yang sudah dibeli tidak dapat ditukar.
        </p>
      </div>
    </article>
  );
}

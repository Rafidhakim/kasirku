import { Plus } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { formatRupiah, statusStok } from '../utils/format';
import styles from './KartuBarang.module.css';

function ambilInfoStok(stok) {
  const status = statusStok(stok);
  if (status === 'habis') {
    return { variant: 'danger', label: 'Habis' };
  }
  if (status === 'hampir') {
    return { variant: 'warning', label: `Hampir habis (sisa ${stok})` };
  }
  return { variant: 'success', label: `Stok ${stok}` };
}

export function KartuBarang({ barang, jumlahDiKeranjang = 0, onTambah }) {
  const habis = barang.stok === 0;
  const batasTercapai = jumlahDiKeranjang >= barang.stok;
  const infoStok = ambilInfoStok(barang.stok);

  return (
    <article className={`${styles.card} ${habis ? styles.habis : ''}`}>
      <div className={styles.top}>
        <span className={styles.kode}>{barang.kode}</span>
        <Badge variant={infoStok.variant}>{infoStok.label}</Badge>
      </div>

      <div className={styles.body}>
        <h3 className={styles.nama}>{barang.nama}</h3>
        <p className={`${styles.harga} tabular-nums`}>
          {formatRupiah(barang.harga)}
        </p>
      </div>

      <div className={styles.footer}>
        <p className={styles.inCart}>
          {jumlahDiKeranjang > 0
            ? `Di keranjang: ${jumlahDiKeranjang}`
            : '\u00A0'}
        </p>
        <Button
          variant="primary"
          fullWidth
          disabled={habis || batasTercapai}
          onClick={() => onTambah(barang.kode)}
          aria-label={`Tambah ${barang.nama} ke keranjang`}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Tambah</span>
        </Button>
      </div>
    </article>
  );
}

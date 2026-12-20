import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard } from 'lucide-react';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { formatRupiah } from '../utils/format';
import {
  hitungDiskon,
  hitungKembalian,
  hitungPersenDiskon,
  hitungPetunjukDiskon,
  hitungTotal,
  hitungTotalBayar,
} from '../utils/hitung';
import styles from './RingkasanBayar.module.css';

const formatterRibuan = new Intl.NumberFormat('id-ID');
const NOMINAL_CEPAT = [50000, 100000, 200000];

export function RingkasanBayar({ keranjang, onProsesBayar }) {
  const navigate = useNavigate();
  const [uangDibayar, setUangDibayar] = useState(0);
  const [pesanError, setPesanError] = useState('');
  const [sedangBayar, setSedangBayar] = useState(false);

  // Seluruh perhitungan memakai fungsi murni dari utils/hitung.js
  const total = hitungTotal(keranjang);
  const persenDiskon = hitungPersenDiskon(total);
  const diskon = hitungDiskon(total);
  const totalBayar = hitungTotalBayar(total);
  const petunjukDiskon = hitungPetunjukDiskon(total);
  const kembalian = hitungKembalian(uangDibayar, totalBayar);

  const nilaiInputTampil =
    uangDibayar > 0 ? formatterRibuan.format(uangDibayar) : '';

  const handleUbahUang = (event) => {
    const hanyaAngka = event.target.value.replace(/\D/g, '');
    const nominal = hanyaAngka === '' ? 0 : parseInt(hanyaAngka, 10);
    setUangDibayar(Number.isNaN(nominal) ? 0 : nominal);
    if (pesanError) {
      setPesanError('');
    }
  };

  const handlePilihNominal = (nominal) => {
    setUangDibayar(nominal);
    if (pesanError) {
      setPesanError('');
    }
  };

  const handleBayar = async () => {
    if (sedangBayar) return;
    setSedangBayar(true);
    const hasil = await onProsesBayar(uangDibayar);
    setSedangBayar(false);

    if (!hasil.ok) {
      setPesanError(hasil.pesan);
      return;
    }

    setUangDibayar(0);
    setPesanError('');
    navigate(`/struk/${hasil.nomor}`);
  };

  const handleKeyDownInput = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleBayar();
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.summary}>
        <div className={styles.row}>
          <span className={styles.label}>Total</span>
          <span className="angka-uang">{formatRupiah(total)}</span>
        </div>

        <div className={styles.row}>
          <span className={styles.label}>Diskon ({persenDiskon}%)</span>
          <span className={`${styles.discountValue} angka-uang`}>
            {diskon > 0 ? `-${formatRupiah(diskon)}` : 'Rp 0'}
          </span>
        </div>

        <div className={`${styles.row} ${styles.totalRow}`}>
          <span className={styles.totalLabel}>Total Bayar</span>
          <span className={`${styles.totalValue} angka-uang`}>
            {formatRupiah(totalBayar)}
          </span>
        </div>

        {total > 0 && petunjukDiskon && (
          <p className={styles.discountHint}>
            Belanja{' '}
            <span className="tabular-nums">
              {formatRupiah(petunjukDiskon.kurang)}
            </span>{' '}
            lagi untuk diskon {petunjukDiskon.persen}%.
          </p>
        )}
      </div>

      <div className={styles.paymentSection}>
        <label htmlFor="input-uang-dibayar" className={styles.inputLabel}>
          Uang Dibayar
        </label>
        <div className={styles.inputBox}>
          <span className={styles.prefix} aria-hidden="true">
            Rp
          </span>
          <input
            id="input-uang-dibayar"
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={nilaiInputTampil}
            onChange={handleUbahUang}
            onKeyDown={handleKeyDownInput}
            className={`${styles.input} angka-uang`}
            aria-label="Nominal uang dibayar"
          />
        </div>

        <div className={styles.quickButtons}>
          <button
            type="button"
            className={styles.quickBtn}
            disabled={totalBayar === 0}
            onClick={() => handlePilihNominal(totalBayar)}
          >
            Uang Pas
          </button>
          {NOMINAL_CEPAT.map((nominal) => (
            <button
              key={nominal}
              type="button"
              className={`${styles.quickBtn} tabular-nums`}
              onClick={() => handlePilihNominal(nominal)}
            >
              {formatterRibuan.format(nominal)}
            </button>
          ))}
        </div>

        {keranjang.length > 0 && uangDibayar >= totalBayar && (
          <p className={`${styles.liveStatus} ${styles.statusGreen} tabular-nums`}>
            Kembalian: {formatRupiah(kembalian)}
          </p>
        )}

        {keranjang.length > 0 && uangDibayar > 0 && uangDibayar < totalBayar && (
          <p className={`${styles.liveStatus} ${styles.statusRed} tabular-nums`}>
            Uang kurang {formatRupiah(totalBayar - uangDibayar)}
          </p>
        )}
      </div>

      {pesanError && <Alert variant="error">{pesanError}</Alert>}

      <Button
        variant="primary"
        fullWidth
        disabled={sedangBayar}
        onClick={handleBayar}
        className={styles.payBtn}
        aria-label="Proses pembayaran transaksi"
      >
        <CreditCard size={18} aria-hidden="true" />
        <span>{sedangBayar ? 'Memproses...' : 'Bayar'}</span>
      </Button>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ScanBarcode,
} from 'lucide-react';
import { Button } from './ui/Button';
import styles from './ScannerInput.module.css';

/**
 * Komponen input khusus USB HID Barcode Scanner (keyboard wedge).
 * Menerima rangkaian karakter dari scanner yang diakhiri Enter, mencegah pemrosesan ganda,
 * dan menjaga fokus tetap siap untuk pemindaian berikutnya.
 */
export function ScannerInput({
  onPindai,
  label = 'Scanner Barcode (USB HID)',
  placeholder = 'Arahkan scanner ke barcode lalu Enter...',
  autoFocus = true,
  inputId = 'input-scanner-barcode',
}) {
  const inputRef = useRef(null);
  const sedangMemprosesRef = useRef(false);
  const timerUmpanBalikRef = useRef(null);

  const [nilai, setNilai] = useState('');
  const [sedangFokus, setSedangFokus] = useState(false);
  const [sedangMemproses, setSedangMemproses] = useState(false);
  const [umpanBalik, setUmpanBalik] = useState(null); // { status, pesan, aksi }

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
    return () => {
      if (timerUmpanBalikRef.current) {
        window.clearTimeout(timerUmpanBalikRef.current);
      }
    };
  }, [autoFocus]);

  const tampilkanUmpanBalik = (hasil) => {
    setUmpanBalik(hasil);
    if (timerUmpanBalikRef.current) {
      window.clearTimeout(timerUmpanBalikRef.current);
    }
    // Pesan sukses hilang otomatis setelah 4 detik; pesan error/aksi bertahan lebih lama (8 detik)
    const durasi = hasil?.status === 'sukses' ? 4000 : 8000;
    timerUmpanBalikRef.current = window.setTimeout(() => {
      setUmpanBalik(null);
    }, durasi);
  };

  const jalankanPindai = async () => {
    const kodeBersih = nilai.trim();
    if (!kodeBersih || sedangMemprosesRef.current) {
      return;
    }

    sedangMemprosesRef.current = true;
    setSedangMemproses(true);
    setNilai('');

    try {
      const hasil = await onPindai(kodeBersih);
      if (hasil) {
        tampilkanUmpanBalik(hasil);
      }
    } finally {
      sedangMemprosesRef.current = false;
      setSedangMemproses(false);
      // Kembalikan fokus ke input scanner agar langsung siap untuk pemindaian berikutnya
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      jalankanPindai();
    }
  };

  const teksStatus = sedangMemproses
    ? 'Mencari produk...'
    : sedangFokus
      ? 'Scanner siap digunakan'
      : 'Klik kolom untuk mengaktifkan scanner';

  const kelasDot = sedangMemproses
    ? styles.dotBusy
    : sedangFokus
      ? styles.dotReady
      : styles.dotIdle;

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <label htmlFor={inputId} className={styles.label}>
          <ScanBarcode size={16} aria-hidden="true" />
          <span>{label}</span>
        </label>
        <span className={styles.statusPill}>
          <span className={`${styles.dot} ${kelasDot}`} aria-hidden="true" />
          <span>{teksStatus}</span>
        </span>
      </div>

      <div className={styles.inputRow}>
        <div className={styles.inputBox}>
          <ScanBarcode
            size={18}
            className={styles.inputIcon}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={nilai}
            onChange={(e) => setNilai(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setSedangFokus(true)}
            onBlur={() => setSedangFokus(false)}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck="false"
            className={`${styles.input} tabular-nums`}
            aria-label={label}
          />
        </div>

        <Button
          variant="primary"
          onClick={jalankanPindai}
          disabled={sedangMemproses || !nilai.trim()}
          className={styles.submitBtn}
          aria-label="Proses barcode yang dimasukkan"
        >
          Cari
        </Button>
      </div>

      <p className={styles.hint}>
        Pastikan scanner USB HID mengirim akhiran Enter (atau klik Cari).
      </p>

      {umpanBalik && (
        <div
          role="status"
          aria-live="polite"
          className={`${styles.feedback} ${
            styles[`fb_${umpanBalik.status}`] || styles.fb_sukses
          }`}
        >
          <div className={styles.feedbackMain}>
            {umpanBalik.status === 'sukses' && (
              <CheckCircle2 size={16} className={styles.fbIcon} aria-hidden="true" />
            )}
            {umpanBalik.status === 'peringatan' && (
              <AlertTriangle size={16} className={styles.fbIcon} aria-hidden="true" />
            )}
            {umpanBalik.status === 'tidak_ditemukan' && (
              <AlertCircle size={16} className={styles.fbIcon} aria-hidden="true" />
            )}
            <span>{umpanBalik.pesan}</span>
          </div>
          {umpanBalik.aksi && (
            <div className={styles.feedbackAction}>{umpanBalik.aksi}</div>
          )}
        </div>
      )}
    </div>
  );
}

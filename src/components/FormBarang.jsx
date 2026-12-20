import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImageOff,
  Loader2,
  ScanBarcode,
  Search,
} from 'lucide-react';
import { apiBarang } from '../api/klien';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import styles from './FormBarang.module.css';

const formatterRibuan = new Intl.NumberFormat('id-ID');

function formatAngkaAwal(nilai) {
  if (nilai === undefined || nilai === null || nilai === '') return '';
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) return String(nilai);
  return formatterRibuan.format(angka);
}

function parseInputAngka(teks, modeDesimal) {
  const bersih = teks.trim();
  if (!bersih) return '';
  if (modeDesimal || bersih.includes(',')) {
    return Number(bersih.replace(',', '.'));
  }
  const tanpaTitik = bersih.replace(/\./g, '');
  if (!/^-?\d+$/.test(tanpaTitik)) {
    return Number(bersih);
  }
  return Number(tanpaTitik);
}

function prosesKetikAngkaRibuan(nilai, nilaiSebelumnya, modeDesimalSebelumnya) {
  if (nilai === '') {
    return { teks: '', modeDesimal: false };
  }

  const mengetikKomaAtauMinus = nilai.includes(',') || nilai.includes('-');
  const titikBaru = !nilaiSebelumnya.includes('.') && nilai.includes('.');

  if (mengetikKomaAtauMinus || titikBaru || modeDesimalSebelumnya) {
    const disaring = nilai.replace(/[^0-9.,-]/g, '');
    const masihDesimal =
      disaring.includes(',') ||
      disaring.includes('-') ||
      (disaring.includes('.') && !/^\d{1,3}(\.\d{3})+$/.test(disaring));
    return { teks: disaring, modeDesimal: masihDesimal };
  }

  const hanyaDigit = nilai.replace(/\D/g, '');
  if (hanyaDigit === '') {
    return { teks: '', modeDesimal: false };
  }

  return {
    teks: formatterRibuan.format(parseInt(hanyaDigit, 10)),
    modeDesimal: false,
  };
}

export function FormBarang({
  dataAwal = null,
  barcodeAwal = '',
  onSubmit,
  onCancel,
}) {
  const modeUbah = Boolean(dataAwal);
  const inputBarcodeRef = useRef(null);
  const inputNamaRef = useRef(null);
  const terakhirEnterBarcodeRef = useRef(0);
  const idLookupRef = useRef(0);

  const [nama, setNama] = useState(dataAwal ? dataAwal.nama : '');
  const [barcode, setBarcode] = useState(
    dataAwal ? dataAwal.barcode || '' : barcodeAwal || ''
  );
  const [siapPindai, setSiapPindai] = useState(false);

  // State Barcode Lookup eksternal (tidak pernah mengisi harga beli, harga jual, atau stok)
  const [statusLookup, setStatusLookup] = useState('idle'); // 'idle' | 'memuat' | 'ditemukan' | 'tidak_ditemukan' | 'galat'
  const [pesanLookup, setPesanLookup] = useState('');
  const [infoEksternal, setInfoEksternal] = useState(null);
  const [tampilkanGambar, setTampilkanGambar] = useState(true);
  const [gambarGagal, setGambarGagal] = useState(false);

  const [hargaTeks, setHargaTeks] = useState(
    dataAwal ? formatAngkaAwal(dataAwal.harga) : ''
  );
  const [hargaModeDesimal, setHargaModeDesimal] = useState(false);
  const [hargaBeliTeks, setHargaBeliTeks] = useState(
    dataAwal ? formatAngkaAwal(dataAwal.hargaBeli) : ''
  );
  const [hargaBeliModeDesimal, setHargaBeliModeDesimal] = useState(false);
  const [stokTeks, setStokTeks] = useState(
    dataAwal ? String(dataAwal.stok) : ''
  );
  const [pesanError, setPesanError] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  // Menjalankan pencarian informasi produk dari database eksternal melalui backend
  const jalankanLookup = useCallback(
    async (kodeTarget) => {
      const bersih = String(kodeTarget || '').trim();
      if (!bersih) return;

      const idSaatIni = idLookupRef.current + 1;
      idLookupRef.current = idSaatIni;

      setStatusLookup('memuat');
      setPesanLookup('Sedang mencari informasi produk...');
      setInfoEksternal(null);
      setGambarGagal(false);
      setTampilkanGambar(true);

      try {
        const hasil = await apiBarang.lookupBarcode(bersih);
        if (idLookupRef.current !== idSaatIni) return;

        if (hasil.ditemukan) {
          setStatusLookup('ditemukan');
          setInfoEksternal(hasil);
          setPesanLookup(
            modeUbah
              ? `Produk ditemukan di ${hasil.sumber}. Periksa hasil sebelum menerapkannya.`
              : `Produk ditemukan di ${hasil.sumber}. Periksa data lalu lengkapi harga & stok.`
          );

          // Pada mode Tambah, isi nama otomatis (dibatasi 40 karakter sesuai aturan DB).
          // Pada mode Edit, jangan menimpa data lama secara otomatis.
          if (!modeUbah && hasil.nama) {
            setNama(hasil.nama.slice(0, 40));
          }
        } else {
          setStatusLookup('tidak_ditemukan');
          setPesanLookup(
            'Produk tidak ditemukan di database eksternal. Silakan isi nama barang secara manual.'
          );
        }
      } catch (err) {
        if (idLookupRef.current !== idSaatIni) return;
        setStatusLookup('galat');
        setPesanLookup(
          err.pesan ||
            'Layanan pencarian sedang tidak tersedia. Silakan isi data secara manual.'
        );
      }
    },
    [modeUbah]
  );

  // Jika modal Tambah Barang dibuka dari Barang Masuk (?tambahBarcode=...), langsung jalankan lookup
  useEffect(() => {
    if (!modeUbah && barcodeAwal) {
      jalankanLookup(barcodeAwal);
    }
  }, [modeUbah, barcodeAwal, jalankanLookup]);

  const handleUbahHarga = (event) => {
    if (pesanError) setPesanError('');
    const hasil = prosesKetikAngkaRibuan(
      event.target.value,
      hargaTeks,
      hargaModeDesimal
    );
    setHargaTeks(hasil.teks);
    setHargaModeDesimal(hasil.modeDesimal);
  };

  const handleUbahHargaBeli = (event) => {
    if (pesanError) setPesanError('');
    const hasil = prosesKetikAngkaRibuan(
      event.target.value,
      hargaBeliTeks,
      hargaBeliModeDesimal
    );
    setHargaBeliTeks(hasil.teks);
    setHargaBeliModeDesimal(hasil.modeDesimal);
  };

  const handleUbahStok = (event) => {
    const disaring = event.target.value.replace(/[^0-9.,-]/g, '');
    setStokTeks(disaring);
    if (pesanError) setPesanError('');
  };

  const handleFokusPindai = () => {
    setSiapPindai(true);
    if (inputBarcodeRef.current) {
      inputBarcodeRef.current.focus();
      inputBarcodeRef.current.select();
    }
  };

  // Mencegah Enter dari scanner mengirim form sekaligus memicu lookup otomatis
  const handleKeyDownBarcode = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      terakhirEnterBarcodeRef.current = Date.now();
      const bersih = barcode.trim();
      setBarcode(bersih);
      setSiapPindai(false);
      if (bersih) {
        jalankanLookup(bersih);
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (Date.now() - terakhirEnterBarcodeRef.current < 150) {
      return;
    }
    if (menyimpan) return;

    const hargaNilai = parseInputAngka(hargaTeks, hargaModeDesimal);
    const hargaBeliNilai = parseInputAngka(hargaBeliTeks, hargaBeliModeDesimal);
    const stokNilai =
      stokTeks.trim() === '' ? '' : Number(stokTeks.trim().replace(',', '.'));
    const barcodeBersih = barcode.trim();

    setMenyimpan(true);
    const hasil = await onSubmit({
      nama,
      barcode: barcodeBersih || null,
      harga: hargaNilai,
      hargaBeli: hargaBeliNilai,
      stok: stokNilai,
    });
    setMenyimpan(false);

    if (!hasil.ok) {
      setPesanError(hasil.pesan);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor="barang-kode" className={styles.label}>
          Kode Barang
        </label>
        <input
          id="barang-kode"
          type="text"
          readOnly
          value={modeUbah ? dataAwal.kode : 'otomatis'}
          className={`${styles.input} ${styles.readonly}`}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="barang-barcode" className={styles.label}>
          Barcode (opsional)
        </label>
        <div className={styles.barcodeRow}>
          <input
            ref={inputBarcodeRef}
            id="barang-barcode"
            type="text"
            value={barcode}
            onChange={(e) => {
              setBarcode(e.target.value);
              if (pesanError) setPesanError('');
            }}
            onKeyDown={handleKeyDownBarcode}
            onBlur={() => setSiapPindai(false)}
            placeholder="Pindai atau ketik barcode lalu Enter..."
            className={`${styles.input} ${styles.barcodeInput} tabular-nums`}
          />
          <Button
            variant="ghost"
            onClick={handleFokusPindai}
            className={styles.scanBtn}
            aria-label="Fokuskan kolom barcode untuk memindai dengan scanner"
          >
            <ScanBarcode size={16} aria-hidden="true" />
            <span>Pindai</span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => jalankanLookup(barcode)}
            disabled={!barcode.trim() || statusLookup === 'memuat'}
            className={styles.scanBtn}
            aria-label="Cari informasi produk dari barcode"
            title="Cari info produk dari database eksternal"
          >
            <Search size={15} aria-hidden="true" />
          </Button>
        </div>

        {siapPindai && statusLookup !== 'memuat' && (
          <span className={styles.scanHint}>
            Menunggu pemindaian: arahkan scanner ke barcode kemasan produk.
          </span>
        )}

        {statusLookup === 'memuat' && (
          <div className={styles.lookupLoading} role="status" aria-live="polite">
            <Loader2 size={15} className={styles.spin} aria-hidden="true" />
            <span>{pesanLookup}</span>
          </div>
        )}

        {statusLookup === 'ditemukan' && infoEksternal && (
          <div className={styles.lookupCard} role="status" aria-live="polite">
            <div className={styles.lookupHeader}>
              <span className={styles.lookupSuccess}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{pesanLookup}</span>
              </span>
            </div>

            <div className={styles.lookupBody}>
              {infoEksternal.gambar && tampilkanGambar && !gambarGagal ? (
                <img
                  src={infoEksternal.gambar}
                  alt={infoEksternal.nama || 'Pratinjau produk'}
                  className={styles.lookupThumb}
                  onError={() => setGambarGagal(true)}
                />
              ) : (
                <div className={styles.lookupPlaceholder} aria-hidden="true">
                  <ImageOff size={18} />
                </div>
              )}

              <div className={styles.lookupMeta}>
                {infoEksternal.nama && (
                  <p className={styles.lookupTitle}>{infoEksternal.nama}</p>
                )}
                {infoEksternal.merek && (
                  <p className={styles.lookupLine}>
                    <strong>Merek:</strong> {infoEksternal.merek}
                  </p>
                )}
                {infoEksternal.kategori && (
                  <p className={styles.lookupLine}>
                    <strong>Kategori:</strong> {infoEksternal.kategori}
                  </p>
                )}
                {infoEksternal.beratBersih && (
                  <p className={styles.lookupLine}>
                    <strong>Berat/Isi:</strong> {infoEksternal.beratBersih}
                  </p>
                )}
                {infoEksternal.deskripsi && (
                  <p className={styles.lookupLine}>
                    <strong>Deskripsi:</strong> {infoEksternal.deskripsi}
                  </p>
                )}
                {infoEksternal.produsen && (
                  <p className={styles.lookupLine}>
                    <strong>Produsen:</strong> {infoEksternal.produsen}
                  </p>
                )}

                <div className={styles.lookupActions}>
                  {modeUbah && infoEksternal.nama && (
                    <button
                      type="button"
                      className={styles.lookupLinkBtn}
                      onClick={() => setNama(infoEksternal.nama.slice(0, 40))}
                    >
                      Gunakan Nama Ini
                    </button>
                  )}
                  {infoEksternal.gambar && !gambarGagal && (
                    <button
                      type="button"
                      className={styles.lookupMutedBtn}
                      onClick={() => setTampilkanGambar((prev) => !prev)}
                    >
                      {tampilkanGambar ? 'Abaikan gambar' : 'Tampilkan gambar'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {(statusLookup === 'tidak_ditemukan' || statusLookup === 'galat') && (
          <Alert variant="warning">{pesanLookup}</Alert>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="barang-nama" className={styles.label}>
          Nama Barang
        </label>
        <input
          ref={inputNamaRef}
          id="barang-nama"
          type="text"
          value={nama}
          onChange={(e) => {
            setNama(e.target.value);
            if (pesanError) setPesanError('');
          }}
          placeholder="Contoh: Roti Tawar"
          className={styles.input}
          autoFocus={!barcodeAwal}
        />
      </div>

      <div className={styles.rowTwo}>
        <div className={styles.field}>
          <label htmlFor="barang-harga" className={styles.label}>
            Harga Jual (Rp)
          </label>
          <input
            id="barang-harga"
            type="text"
            inputMode="numeric"
            value={hargaTeks}
            onChange={handleUbahHarga}
            placeholder="15.000"
            className={`${styles.input} angka-uang`}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="barang-harga-beli" className={styles.label}>
            Harga Beli (Rp)
          </label>
          <input
            id="barang-harga-beli"
            type="text"
            inputMode="numeric"
            value={hargaBeliTeks}
            onChange={handleUbahHargaBeli}
            placeholder="12.000"
            className={`${styles.input} angka-uang`}
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="barang-stok" className={styles.label}>
          Stok
        </label>
        <input
          id="barang-stok"
          type="text"
          inputMode="numeric"
          value={stokTeks}
          onChange={handleUbahStok}
          placeholder="20"
          className={`${styles.input} angka-uang`}
        />
      </div>

      {pesanError && <Alert variant="error">{pesanError}</Alert>}

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={menyimpan}>
          Batal
        </Button>
        <Button variant="primary" type="submit" disabled={menyimpan}>
          {menyimpan ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </div>
    </form>
  );
}

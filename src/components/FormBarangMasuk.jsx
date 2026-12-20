import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { apiBarang, apiBarangMasuk } from '../api/klien';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { ScannerInput } from './ScannerInput';
import { formatRupiah, tanggalWIB } from '../utils/format';
import styles from './FormBarangMasuk.module.css';

const formatterRibuan = new Intl.NumberFormat('id-ID');

function formatAngkaRibuan(nilai) {
  if (nilai === undefined || nilai === null || nilai === '') return '';
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) return String(nilai);
  return formatterRibuan.format(angka);
}

// Mengubah teks input harga beli (ribuan atau desimal/negatif) menjadi angka murni
function parseInputHarga(teks, modeDesimal) {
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

export function FormBarangMasuk({ barangList, kodeAwal = '', onBerhasil }) {
  const navigate = useNavigate();
  const hariIni = tanggalWIB();

  // Mode scan: daftar beberapa produk hasil pemindaian barcode sebelum disimpan ke server
  const [daftarScan, setDaftarScan] = useState([]);

  // Mode pilih manual satu produk (seperti tahap sebelumnya)
  const [kode, setKode] = useState('');
  const [jumlahTeks, setJumlahTeks] = useState('');
  const [hargaBeliTeks, setHargaBeliTeks] = useState('');
  const [hargaModeDesimal, setHargaModeDesimal] = useState(false);

  const [tanggal, setTanggal] = useState(hariIni);
  const [catatan, setCatatan] = useState('');
  const [pesanError, setPesanError] = useState('');
  const [pesanSukses, setPesanSukses] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  const sudahInisialisasiKodeRef = useRef(false);
  const timerSuksesRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerSuksesRef.current) {
        window.clearTimeout(timerSuksesRef.current);
      }
    };
  }, []);

  // Jika URL memuat ?kode=B001, pilih barang dan isi harga beli saat daftar barang sudah siap
  useEffect(() => {
    if (!kodeAwal || sudahInisialisasiKodeRef.current || barangList.length === 0) {
      return;
    }
    const cocok = barangList.find((b) => b.kode === kodeAwal);
    if (cocok) {
      sudahInisialisasiKodeRef.current = true;
      setKode(cocok.kode);
      setHargaBeliTeks(formatAngkaRibuan(cocok.hargaBeli));
      setHargaModeDesimal(false);
    }
  }, [kodeAwal, barangList]);

  const tampilkanSukses = (teks) => {
    setPesanSukses(teks);
    if (timerSuksesRef.current) {
      window.clearTimeout(timerSuksesRef.current);
    }
    timerSuksesRef.current = window.setTimeout(() => {
      setPesanSukses('');
    }, 5000);
  };

  // Menangani pemindaian barcode produk untuk daftar barang masuk (tidak mengubah stok sebelum disimpan)
  const handlePindaiBarcode = useCallback(
    async (barcode) => {
      try {
        const barang = await apiBarang.cariByBarcode(barcode);
        let jumlahBaru = 1;

        setDaftarScan((prev) => {
          const ada = prev.find((item) => item.kode === barang.kode);
          if (ada) {
            jumlahBaru = (Number(ada.jumlah) || 0) + 1;
            return prev.map((item) =>
              item.kode === barang.kode
                ? { ...item, jumlah: jumlahBaru, stokSekarang: barang.stok }
                : item
            );
          }
          return [
            ...prev,
            {
              kode: barang.kode,
              nama: barang.nama,
              stokSekarang: barang.stok,
              hargaJual: barang.harga,
              hargaBeliAwal: barang.hargaBeli,
              hargaBeliTeks: formatAngkaRibuan(barang.hargaBeli),
              jumlah: 1,
            },
          ];
        });

        setPesanError('');
        return {
          status: 'sukses',
          pesan: `${barang.nama} masuk daftar (×${jumlahBaru}).`,
        };
      } catch (err) {
        if (err.status === 404) {
          return {
            status: 'tidak_ditemukan',
            pesan: `Produk belum terdaftar (${barcode}).`,
            aksi: (
              <Button
                variant="primary"
                className={styles.registerBtn}
                onClick={() =>
                  navigate(
                    `/barang?tambahBarcode=${encodeURIComponent(barcode)}`
                  )
                }
              >
                <Plus size={14} aria-hidden="true" />
                <span>Daftarkan Produk</span>
              </Button>
            ),
          };
        }
        return {
          status: 'peringatan',
          pesan: err.pesan || 'Gagal memeriksa barcode.',
        };
      }
    },
    [navigate]
  );

  const handleUbahJumlahScan = (kodeTarget, nilaiMentah) => {
    const disaring = nilaiMentah.replace(/[^0-9]/g, '');
    setDaftarScan((prev) =>
      prev.map((item) =>
        item.kode === kodeTarget
          ? { ...item, jumlah: disaring === '' ? '' : parseInt(disaring, 10) }
          : item
      )
    );
    if (pesanError) setPesanError('');
  };

  const handleUbahHargaBeliScan = (kodeTarget, nilaiMentah) => {
    const hanyaDigit = nilaiMentah.replace(/\D/g, '');
    const terformat =
      hanyaDigit === '' ? '' : formatterRibuan.format(parseInt(hanyaDigit, 10));
    setDaftarScan((prev) =>
      prev.map((item) =>
        item.kode === kodeTarget ? { ...item, hargaBeliTeks: terformat } : item
      )
    );
    if (pesanError) setPesanError('');
  };

  const handleHapusItemScan = (kodeTarget) => {
    setDaftarScan((prev) => prev.filter((item) => item.kode !== kodeTarget));
  };

  const barangTerpilih = barangList.find((b) => b.kode === kode) || null;

  const handlePilihBarang = (event) => {
    const kodeBaru = event.target.value;
    setKode(kodeBaru);
    if (pesanError) setPesanError('');

    const cocok = barangList.find((b) => b.kode === kodeBaru);
    if (cocok) {
      setHargaBeliTeks(formatAngkaRibuan(cocok.hargaBeli));
      setHargaModeDesimal(false);
    } else {
      setHargaBeliTeks('');
      setHargaModeDesimal(false);
    }
  };

  const handleUbahJumlah = (event) => {
    const disaring = event.target.value.replace(/[^0-9.,-]/g, '');
    setJumlahTeks(disaring);
    if (pesanError) setPesanError('');
  };

  const handleUbahHargaBeli = (event) => {
    const nilai = event.target.value;
    if (pesanError) setPesanError('');

    if (nilai === '') {
      setHargaModeDesimal(false);
      setHargaBeliTeks('');
      return;
    }

    const mengetikKomaAtauMinus = nilai.includes(',') || nilai.includes('-');
    const titikBaru = !hargaBeliTeks.includes('.') && nilai.includes('.');

    if (mengetikKomaAtauMinus || titikBaru || hargaModeDesimal) {
      const disaring = nilai.replace(/[^0-9.,-]/g, '');
      const masihDesimal =
        disaring.includes(',') ||
        disaring.includes('-') ||
        (disaring.includes('.') && !/^\d{1,3}(\.\d{3})+$/.test(disaring));
      setHargaModeDesimal(masihDesimal);
      setHargaBeliTeks(disaring);
      return;
    }

    const hanyaDigit = nilai.replace(/\D/g, '');
    if (hanyaDigit === '') {
      setHargaBeliTeks('');
      return;
    }

    setHargaBeliTeks(formatterRibuan.format(parseInt(hanyaDigit, 10)));
  };

  const modeDaftarScan = daftarScan.length > 0;

  // Perhitungan pratinjau langsung (live) untuk mode manual satu barang
  const jumlahAngka =
    jumlahTeks.trim() === ''
      ? NaN
      : Number(jumlahTeks.trim().replace(',', '.'));
  const jumlahValid = Number.isInteger(jumlahAngka) && jumlahAngka >= 1;

  const hargaBeliAngka = parseInputHarga(hargaBeliTeks, hargaModeDesimal);
  const hargaBeliValid =
    hargaBeliAngka !== '' &&
    Number.isInteger(hargaBeliAngka) &&
    hargaBeliAngka >= 0;

  const totalNilaiLive =
    jumlahValid && hargaBeliValid ? jumlahAngka * hargaBeliAngka : null;
  const hargaBeliBerubah =
    barangTerpilih &&
    hargaBeliValid &&
    hargaBeliAngka !== barangTerpilih.hargaBeli;
  const hargaBeliTinggi =
    barangTerpilih && hargaBeliValid && hargaBeliAngka >= barangTerpilih.harga;

  // Validasi dan simpan (mendukung mode daftar hasil scan maupun mode manual)
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (menyimpan) return;
    setPesanError('');

    const batasHariIni = tanggalWIB();
    if (!tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || tanggal > batasHariIni) {
      setPesanError('Tanggal tidak valid.');
      return;
    }

    if (catatan.length > 100) {
      setPesanError('Catatan maksimal 100 karakter.');
      return;
    }

    if (modeDaftarScan) {
      // Validasi seluruh item hasil pindai sebelum mengirim ke server
      const payloadList = [];
      for (let i = 0; i < daftarScan.length; i += 1) {
        const item = daftarScan[i];
        const jml = Number(item.jumlah);
        const beli = parseInputHarga(item.hargaBeliTeks, false);

        if (!Number.isInteger(jml) || jml < 1) {
          setPesanError(`Jumlah ${item.nama} harus angka bulat minimal 1.`);
          return;
        }
        if (beli === '' || !Number.isInteger(beli) || beli < 0) {
          setPesanError(`Harga beli ${item.nama} harus angka bulat minimal 0.`);
          return;
        }
        payloadList.push({
          kode: item.kode,
          jumlah: jml,
          hargaBeli: beli,
          tanggal,
          catatan: catatan.trim() || undefined,
        });
      }

      setMenyimpan(true);
      try {
        let hasilTerakhir = null;
        for (let i = 0; i < payloadList.length; i += 1) {
          hasilTerakhir = await apiBarangMasuk.catat(payloadList[i]);
        }

        const pesan =
          payloadList.length === 1 && hasilTerakhir
            ? `Barang masuk tercatat. Stok ${hasilTerakhir.nama} sekarang ${hasilTerakhir.stokTerbaru}.`
            : `${payloadList.length} produk barang masuk berhasil tercatat.`;
        tampilkanSukses(pesan);

        setDaftarScan([]);
        setCatatan('');
        await onBerhasil(hasilTerakhir);
      } catch (err) {
        setPesanError(err.pesan || 'Gagal menyimpan catatan barang masuk.');
        await onBerhasil();
      } finally {
        setMenyimpan(false);
      }
      return;
    }

    // Mode manual satu barang
    if (!kode) {
      setPesanError('Pilih barang terlebih dahulu.');
      return;
    }

    if (!jumlahValid) {
      setPesanError('Jumlah harus angka bulat minimal 1.');
      return;
    }

    if (!hargaBeliValid) {
      setPesanError('Harga beli harus angka bulat minimal 0.');
      return;
    }

    setMenyimpan(true);
    try {
      const hasil = await apiBarangMasuk.catat({
        kode,
        jumlah: jumlahAngka,
        hargaBeli: hargaBeliAngka,
        tanggal,
        catatan: catatan.trim() || undefined,
      });

      tampilkanSukses(
        `Barang masuk tercatat. Stok ${hasil.nama} sekarang ${hasil.stokTerbaru}.`
      );

      setJumlahTeks('');
      setCatatan('');
      setHargaBeliTeks(formatAngkaRibuan(hasil.hargaBeli));
      setHargaModeDesimal(false);

      await onBerhasil(hasil);
    } catch (err) {
      setPesanError(err.pesan || 'Gagal menyimpan catatan barang masuk.');
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className={styles.root}>
      <ScannerInput
        inputId="scanner-barang-masuk"
        label="Pindai Barcode Barang Masuk"
        placeholder="Pindai barcode produk dari pemasok..."
        onPindai={handlePindaiBarcode}
        autoFocus={!kodeAwal}
      />

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {pesanSukses && (
          <div className={styles.successWrap}>
            <Alert variant="success">{pesanSukses}</Alert>
            <button
              type="button"
              className={styles.closeSuccess}
              onClick={() => setPesanSukses('')}
              aria-label="Tutup pesan sukses"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}

        {modeDaftarScan ? (
          <div className={styles.scanQueue}>
            <div className={styles.scanQueueHeader}>
              <span className={styles.label}>
                Daftar Hasil Pindai ({daftarScan.length} produk)
              </span>
              <button
                type="button"
                className={styles.clearQueueBtn}
                onClick={() => setDaftarScan([])}
              >
                Batal pindai
              </button>
            </div>

            <ul className={styles.scanList}>
              {daftarScan.map((item) => (
                <li key={item.kode} className={styles.scanItem}>
                  <div className={styles.scanItemTop}>
                    <div>
                      <p className={styles.scanItemName}>{item.nama}</p>
                      <span className={styles.scanItemMeta}>
                        {item.kode} · Stok {item.stokSekarang} →{' '}
                        {item.stokSekarang + (Number(item.jumlah) || 0)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => handleHapusItemScan(item.kode)}
                      aria-label={`Hapus ${item.nama} dari daftar barang masuk`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>

                  <div className={styles.scanItemInputs}>
                    <label className={styles.miniField}>
                      <span>Jumlah</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.jumlah}
                        onChange={(e) =>
                          handleUbahJumlahScan(item.kode, e.target.value)
                        }
                        className={`${styles.miniInput} angka-uang`}
                        aria-label={`Jumlah masuk ${item.nama}`}
                      />
                    </label>
                    <label className={styles.miniField}>
                      <span>Harga Beli (Rp)</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.hargaBeliTeks}
                        onChange={(e) =>
                          handleUbahHargaBeliScan(item.kode, e.target.value)
                        }
                        className={`${styles.miniInput} angka-uang`}
                        aria-label={`Harga beli ${item.nama}`}
                      />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className={styles.field}>
              <label htmlFor="bm-barang" className={styles.label}>
                Atau Pilih Barang Manual
              </label>
              <select
                id="bm-barang"
                value={kode}
                onChange={handlePilihBarang}
                className={styles.select}
              >
                <option value="">Pilih barang</option>
                {barangList.map((barang) => (
                  <option key={barang.kode} value={barang.kode}>
                    {barang.kode} · {barang.nama} (stok {barang.stok})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.rowTwo}>
              <div className={styles.field}>
                <label htmlFor="bm-jumlah" className={styles.label}>
                  Jumlah
                </label>
                <input
                  id="bm-jumlah"
                  type="text"
                  inputMode="numeric"
                  value={jumlahTeks}
                  onChange={handleUbahJumlah}
                  placeholder="20"
                  className={`${styles.input} angka-uang`}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="bm-harga-beli" className={styles.label}>
                  Harga Beli / unit (Rp)
                </label>
                <input
                  id="bm-harga-beli"
                  type="text"
                  inputMode="numeric"
                  value={hargaBeliTeks}
                  onChange={handleUbahHargaBeli}
                  placeholder="12.500"
                  className={`${styles.input} angka-uang`}
                />
              </div>
            </div>
          </>
        )}

        <div className={styles.field}>
          <label htmlFor="bm-tanggal" className={styles.label}>
            Tanggal
          </label>
          <input
            id="bm-tanggal"
            type="date"
            max={hariIni}
            value={tanggal}
            onChange={(e) => {
              setTanggal(e.target.value);
              if (pesanError) setPesanError('');
            }}
            className={styles.input}
          />
        </div>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="bm-catatan" className={styles.label}>
              Catatan (opsional)
            </label>
            <span
              className={`${styles.counter} ${
                catatan.length > 100 ? styles.counterOver : ''
              } tabular-nums`}
            >
              {catatan.length}/100
            </span>
          </div>
          <input
            id="bm-catatan"
            type="text"
            value={catatan}
            onChange={(e) => {
              setCatatan(e.target.value);
              if (pesanError) setPesanError('');
            }}
            placeholder="Contoh: Restok dari pemasok utama"
            className={styles.input}
          />
        </div>

        {!modeDaftarScan &&
        ((barangTerpilih && jumlahValid) ||
          totalNilaiLive !== null ||
          hargaBeliBerubah) ? (
          <div className={styles.liveBox}>
            {barangTerpilih && jumlahValid && (
              <p className={`${styles.liveRow} tabular-nums`}>
                Stok sekarang: <strong>{barangTerpilih.stok}</strong> → setelah
                masuk: <strong>{barangTerpilih.stok + jumlahAngka}</strong>
              </p>
            )}
            {totalNilaiLive !== null && (
              <p className={`${styles.liveRow} tabular-nums`}>
                Total nilai: <strong>{formatRupiah(totalNilaiLive)}</strong>
              </p>
            )}
            {hargaBeliBerubah && (
              <p className={`${styles.liveHint} tabular-nums`}>
                Harga beli barang akan diperbarui menjadi{' '}
                {formatRupiah(hargaBeliAngka)}.
              </p>
            )}
          </div>
        ) : null}

        {!modeDaftarScan && hargaBeliTinggi && (
          <Alert variant="warning">
            Harga beli lebih tinggi atau sama dengan harga jual. Periksa kembali.
          </Alert>
        )}

        {pesanError && <Alert variant="error">{pesanError}</Alert>}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          disabled={menyimpan}
          className={styles.submitBtn}
        >
          <Save size={17} aria-hidden="true" />
          <span>
            {menyimpan
              ? 'Menyimpan...'
              : modeDaftarScan
                ? `Simpan Barang Masuk (${daftarScan.length})`
                : 'Simpan'}
          </span>
        </Button>
      </form>
    </div>
  );
}

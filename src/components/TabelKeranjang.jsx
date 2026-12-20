import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { Alert } from './ui/Alert';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { formatRupiah } from '../utils/format';
import { hitungTotal } from '../utils/hitung';
import styles from './TabelKeranjang.module.css';

export function TabelKeranjang({
  keranjang,
  barangList,
  onUbahJumlah,
  onHapusItem,
  onKosongkan,
}) {
  // Menyimpan teks input sementara per kode agar pengguna bisa mengosongkan input saat mengetik
  const [draftInput, setDraftInput] = useState({});
  const [peringatanStok, setPeringatanStok] = useState('');
  const [modalKonfirmasiBuka, setModalKonfirmasiBuka] = useState(false);
  const timerPeringatanRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerPeringatanRef.current) {
        window.clearTimeout(timerPeringatanRef.current);
      }
    };
  }, []);

  // Menampilkan peringatan batas stok selama 3 detik
  const tampilkanPeringatanStok = (stokTersedia) => {
    setPeringatanStok(`Stok tidak cukup. Tersedia: ${stokTersedia}.`);
    if (timerPeringatanRef.current) {
      window.clearTimeout(timerPeringatanRef.current);
    }
    timerPeringatanRef.current = window.setTimeout(() => {
      setPeringatanStok('');
    }, 3000);
  };

  const cariStokBarang = (kode) => {
    const barang = barangList.find((b) => b.kode === kode);
    return barang ? barang.stok : 0;
  };

  // Validasi jumlah saat pengguna mengetik langsung di kolom input
  const handleKetikJumlah = (kode, nilaiMentah) => {
    const hanyaAngka = nilaiMentah.replace(/\D/g, '');

    // Izinkan kosong sementara saat mengetik; akan dikembalikan ke nilai valid saat blur
    if (hanyaAngka === '') {
      setDraftInput((prev) => ({ ...prev, [kode]: '' }));
      return;
    }

    const angka = parseInt(hanyaAngka, 10);
    if (Number.isNaN(angka) || angka < 1) {
      setDraftInput((prev) => ({ ...prev, [kode]: '' }));
      return;
    }

    const stokTersedia = cariStokBarang(kode);
    if (angka > stokTersedia) {
      tampilkanPeringatanStok(stokTersedia);
      onUbahJumlah(kode, stokTersedia);
      setDraftInput((prev) => {
        const salinan = { ...prev };
        delete salinan[kode];
        return salinan;
      });
      return;
    }

    setDraftInput((prev) => ({ ...prev, [kode]: String(angka) }));
    onUbahJumlah(kode, angka);
  };

  // Kembalikan teks input ke jumlah valid terakhir saat input kehilangan fokus
  const handleBlurJumlah = (kode) => {
    setDraftInput((prev) => {
      if (!(kode in prev)) return prev;
      const salinan = { ...prev };
      delete salinan[kode];
      return salinan;
    });
  };

  const handleTambahSatu = (item) => {
    const stokTersedia = cariStokBarang(item.kode);
    if (item.jumlah >= stokTersedia) {
      tampilkanPeringatanStok(stokTersedia);
      return;
    }
    onUbahJumlah(item.kode, item.jumlah + 1);
  };

  const handleKurangSatu = (item) => {
    if (item.jumlah <= 1) return;
    onUbahJumlah(item.kode, item.jumlah - 1);
  };

  const handleKonfirmasiKosongkan = () => {
    onKosongkan();
    setDraftInput({});
    setPeringatanStok('');
    setModalKonfirmasiBuka(false);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <span className={styles.itemCount}>
          {keranjang.length} item di keranjang
        </span>
        <Button
          variant="ghost"
          disabled={keranjang.length === 0}
          onClick={() => setModalKonfirmasiBuka(true)}
          className={styles.clearBtn}
          aria-label="Kosongkan seluruh keranjang"
        >
          Kosongkan Keranjang
        </Button>
      </div>

      {peringatanStok && <Alert variant="warning">{peringatanStok}</Alert>}

      {keranjang.length === 0 ? (
        <div className={styles.emptyState}>
          <ShoppingCart size={34} strokeWidth={1.7} aria-hidden="true" />
          <p className={styles.emptyText}>
            Keranjang masih kosong. Pilih barang di sebelah kiri.
          </p>
        </div>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.colNo}>No</th>
                <th>Nama</th>
                <th className={styles.colRight}>Harga</th>
                <th className={styles.colCenter}>Jumlah</th>
                <th className={styles.colRight}>Subtotal</th>
                <th className={styles.colAction}>Hapus</th>
              </tr>
            </thead>
            <tbody>
              {keranjang.map((item, index) => {
                const nilaiTampil =
                  item.kode in draftInput
                    ? draftInput[item.kode]
                    : String(item.jumlah);
                const subtotal = hitungTotal([item]);

                return (
                  <tr key={item.kode}>
                    <td className={`${styles.colNo} tabular-nums`}>
                      {index + 1}
                    </td>
                    <td className={styles.namaCell}>{item.nama}</td>
                    <td className="angka-uang">
                      {formatRupiah(item.hargaSatuan)}
                    </td>
                    <td>
                      <div className={styles.qtyControl}>
                        <button
                          type="button"
                          className={styles.qtyBtn}
                          disabled={item.jumlah <= 1}
                          onClick={() => handleKurangSatu(item)}
                          aria-label={`Kurangi jumlah ${item.nama}`}
                        >
                          <Minus size={13} aria-hidden="true" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          className={`${styles.qtyInput} tabular-nums`}
                          value={nilaiTampil}
                          onChange={(e) =>
                            handleKetikJumlah(item.kode, e.target.value)
                          }
                          onBlur={() => handleBlurJumlah(item.kode)}
                          aria-label={`Jumlah ${item.nama}`}
                        />
                        <button
                          type="button"
                          className={styles.qtyBtn}
                          onClick={() => handleTambahSatu(item)}
                          aria-label={`Tambah jumlah ${item.nama}`}
                        >
                          <Plus size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="angka-uang">{formatRupiah(subtotal)}</td>
                    <td className={styles.colAction}>
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={() => onHapusItem(item.kode)}
                        aria-label={`Hapus ${item.nama} dari keranjang`}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalKonfirmasiBuka}
        title="Kosongkan Keranjang?"
        message="Semua barang yang sudah dipilih di keranjang akan dihapus. Lanjutkan?"
        cancelLabel="Batal"
        confirmLabel="Ya, Kosongkan"
        confirmVariant="danger"
        onCancel={() => setModalKonfirmasiBuka(false)}
        onConfirm={handleKonfirmasiKosongkan}
      />
    </div>
  );
}

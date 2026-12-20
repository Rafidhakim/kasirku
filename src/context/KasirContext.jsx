import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
} from 'react';
import { apiBarang, apiTransaksi } from '../api/klien';
import { useAuth } from './AuthContext';
import { formatRupiah } from '../utils/format';
import { hitungTotal, hitungTotalBayar } from '../utils/hitung';
import { hapusStorage } from '../utils/storage';

const KasirContext = createContext(null);

const STATE_AWAL = {
  barang: [],
  transaksi: [],
  keranjang: [],
  memuat: false,
  galat: null,
};

/**
 * Menyinkronkan isi keranjang klien setiap kali daftar barang dimuat ulang dari server:
 * perbarui nama & harga jual, batasi jumlah ke stok terbaru, dan hapus item yang nonaktif/habis.
 */
function sinkronkanKeranjang(keranjang, barangBaru) {
  const petaBarang = new Map(barangBaru.map((b) => [b.kode, b]));

  return keranjang
    .map((item) => {
      const barangTerkini = petaBarang.get(item.kode);
      if (!barangTerkini || barangTerkini.stok <= 0) {
        return null;
      }
      return {
        ...item,
        nama: barangTerkini.nama,
        hargaSatuan: barangTerkini.harga,
        jumlah: Math.min(item.jumlah, barangTerkini.stok),
      };
    })
    .filter(Boolean);
}

/**
 * Reducer murni untuk mengelola daftar barang, riwayat transaksi, dan keranjang klien.
 */
function kasirReducer(state, action) {
  switch (action.type) {
    case 'MULAI_MUAT':
      return { ...state, memuat: true, galat: null };

    case 'SET_GALAT':
      return { ...state, memuat: false, galat: action.payload };

    case 'SET_SEMUA_DATA':
      return {
        ...state,
        barang: action.payload.barang,
        transaksi: action.payload.transaksi,
        keranjang: sinkronkanKeranjang(state.keranjang, action.payload.barang),
        memuat: false,
        galat: null,
      };

    case 'SET_BARANG':
      return {
        ...state,
        barang: action.payload,
        keranjang: sinkronkanKeranjang(state.keranjang, action.payload),
      };

    case 'SET_TRANSAKSI':
      return {
        ...state,
        transaksi: action.payload,
      };

    case 'BERSIHKAN_SEMUA':
      return { ...STATE_AWAL };

    // Menambah barang ke keranjang; gabungkan jumlah jika sudah ada dan tolak jika melebihi stok
    case 'TAMBAH_KE_KERANJANG': {
      const { kode, jumlah = 1 } = action.payload;
      const barangDitemukan = state.barang.find((b) => b.kode === kode);
      if (!barangDitemukan || jumlah <= 0) {
        return state;
      }

      const itemAda = state.keranjang.find((item) => item.kode === kode);
      const jumlahBaru = (itemAda ? itemAda.jumlah : 0) + jumlah;

      if (jumlahBaru > barangDitemukan.stok) {
        return state;
      }

      const keranjangBaru = itemAda
        ? state.keranjang.map((item) =>
            item.kode === kode ? { ...item, jumlah: jumlahBaru } : item
          )
        : [
            ...state.keranjang,
            {
              kode: barangDitemukan.kode,
              nama: barangDitemukan.nama,
              hargaSatuan: barangDitemukan.harga,
              jumlah: jumlahBaru,
            },
          ];

      return { ...state, keranjang: keranjangBaru };
    }

    // Mengubah jumlah item di keranjang; hapus jika <= 0 dan batasi maksimal sesuai stok
    case 'UBAH_JUMLAH': {
      const { kode, jumlah } = action.payload;
      if (jumlah <= 0) {
        return {
          ...state,
          keranjang: state.keranjang.filter((item) => item.kode !== kode),
        };
      }

      const barangDitemukan = state.barang.find((b) => b.kode === kode);
      if (!barangDitemukan) {
        return state;
      }

      const jumlahTerbatas = Math.min(jumlah, barangDitemukan.stok);
      return {
        ...state,
        keranjang: state.keranjang.map((item) =>
          item.kode === kode ? { ...item, jumlah: jumlahTerbatas } : item
        ),
      };
    }

    case 'HAPUS_ITEM':
      return {
        ...state,
        keranjang: state.keranjang.filter(
          (item) => item.kode !== action.payload.kode
        ),
      };

    case 'KOSONGKAN_KERANJANG':
      return { ...state, keranjang: [] };

    // Menambahkan transaksi hasil server ke awal daftar dan mengosongkan keranjang
    case 'SIMPAN_TRANSAKSI_BARU':
      return {
        ...state,
        keranjang: [],
        transaksi: [action.payload, ...state.transaksi],
      };

    default:
      return state;
  }
}

export function KasirProvider({ children }) {
  const { status } = useAuth();
  const [state, dispatch] = useReducer(kasirReducer, STATE_AWAL);

  // Bersihkan diam-diam sisa kunci localStorage lama (barang & transaksi tidak lagi disimpan di browser)
  useEffect(() => {
    hapusStorage('barang');
    hapusStorage('transaksi');
  }, []);

  const muatSemua = useCallback(async () => {
    dispatch({ type: 'MULAI_MUAT' });
    try {
      const [barang, transaksi] = await Promise.all([
        apiBarang.daftar(),
        apiTransaksi.daftar(),
      ]);
      dispatch({ type: 'SET_SEMUA_DATA', payload: { barang, transaksi } });
    } catch (err) {
      dispatch({
        type: 'SET_GALAT',
        payload: err.pesan || 'Gagal memuat data dari server.',
      });
    }
  }, []);

  const muatBarang = useCallback(async () => {
    try {
      const barang = await apiBarang.daftar();
      dispatch({ type: 'SET_BARANG', payload: barang });
      return { ok: true };
    } catch (err) {
      dispatch({
        type: 'SET_GALAT',
        payload: err.pesan || 'Gagal memuat daftar barang.',
      });
      return { ok: false, pesan: err.pesan };
    }
  }, []);

  const muatTransaksi = useCallback(async () => {
    try {
      const transaksi = await apiTransaksi.daftar();
      dispatch({ type: 'SET_TRANSAKSI', payload: transaksi });
      return { ok: true };
    } catch (err) {
      dispatch({
        type: 'SET_GALAT',
        payload: err.pesan || 'Gagal memuat riwayat transaksi.',
      });
      return { ok: false, pesan: err.pesan };
    }
  }, []);

  // Muat data otomatis saat pengguna masuk; bersihkan seluruh state saat keluar
  useEffect(() => {
    if (status === 'masuk') {
      muatSemua();
    } else if (status === 'keluar') {
      dispatch({ type: 'BERSIHKAN_SEMUA' });
    }
  }, [status, muatSemua]);

  /**
   * Memvalidasi cepat di klien, lalu mengirim transaksi ke server agar dihitung & disimpan secara atomik.
   * Klien hanya mengirim kode dan jumlah (bukan harga atau total).
   */
  const prosesBayar = async (uangDibayar) => {
    if (state.keranjang.length === 0) {
      return { ok: false, pesan: 'Keranjang masih kosong.' };
    }

    const nominalUang = Number(uangDibayar);
    if (!Number.isFinite(nominalUang) || nominalUang <= 0) {
      return { ok: false, pesan: 'Masukkan nominal uang yang valid.' };
    }

    // Validasi pratinjau agar kasir langsung mendapat umpan balik sebelum request dikirim
    const totalPratinjau = hitungTotal(state.keranjang);
    const totalBayarPratinjau = hitungTotalBayar(totalPratinjau);
    if (nominalUang < totalBayarPratinjau) {
      const kurang = totalBayarPratinjau - nominalUang;
      return { ok: false, pesan: `Uang kurang ${formatRupiah(kurang)}.` };
    }

    try {
      const transaksiHasil = await apiTransaksi.buat({
        items: state.keranjang.map((item) => ({
          kode: item.kode,
          jumlah: item.jumlah,
        })),
        uangDibayar: nominalUang,
      });

      dispatch({ type: 'SIMPAN_TRANSAKSI_BARU', payload: transaksiHasil });
      await muatBarang();
      return { ok: true, nomor: transaksiHasil.nomor };
    } catch (err) {
      // Muat ulang barang bila gagal (misal stok berubah di perangkat lain)
      await muatBarang();
      return {
        ok: false,
        pesan: err.pesan || 'Gagal memproses transaksi.',
      };
    }
  };

  const tambahBarang = async (input) => {
    try {
      await apiBarang.tambah(input);
      await muatBarang();
      return { ok: true };
    } catch (err) {
      return { ok: false, pesan: err.pesan || 'Gagal menambah barang.' };
    }
  };

  const ubahBarang = async (kode, input) => {
    try {
      await apiBarang.ubah(kode, input);
      await muatBarang();
      return { ok: true };
    } catch (err) {
      return { ok: false, pesan: err.pesan || 'Gagal mengubah barang.' };
    }
  };

  const hapusBarang = async (kode) => {
    try {
      await apiBarang.hapus(kode);
      await muatBarang();
      return { ok: true };
    } catch (err) {
      return { ok: false, pesan: err.pesan || 'Gagal menghapus barang.' };
    }
  };

  return (
    <KasirContext.Provider
      value={{
        state,
        dispatch,
        muatSemua,
        muatBarang,
        muatTransaksi,
        prosesBayar,
        tambahBarang,
        ubahBarang,
        hapusBarang,
      }}
    >
      {children}
    </KasirContext.Provider>
  );
}

export function useKasir() {
  const context = useContext(KasirContext);
  if (!context) {
    throw new Error('useKasir harus digunakan di dalam KasirProvider');
  }
  return context;
}

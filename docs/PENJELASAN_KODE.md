# Panduan Penjelasan Kode KasirKu

Dokumen ini disusun sebagai bahan presentasi video dan laporan agar setiap bagian kode **KasirKu** mudah dipahami dan dijelaskan dengan bahasa sederhana.

---

## 1. Peta Materi Dasar Pemrograman ke Kode

| Materi | File dan Nama Fungsi | Penjelasan |
| --- | --- | --- |
| **Variabel dan Tipe Data** | `src/config.js` (`NAMA_TOKO`, `NAMA_KASIR`, `ALAMAT_TOKO`) | Menyimpan data teks (`string`) identitas toko dan kasir sebagai konstanta (`const`) agar mudah dipakai ulang di banyak halaman. |
| **Variabel dan Tipe Data** | `src/data/barangAwal.js` (`barangAwal`) | Menyimpan daftar barang berisi objek dengan properti bertipe `string` (`kode`, `nama`) dan `number` (`harga`, `stok`). |
| **Percabangan (`if / else`)** | `src/utils/hitung.js` (`hitungPersenDiskon`, `hitungPetunjukDiskon`) | Memilih persentase diskon bertingkat (`10%`, `5%`, `3%`, atau `0%`) berdasarkan besaran total belanja. |
| **Percabangan (`if / else`)** | `src/utils/format.js` (`statusStok`) | Menentukan status stok barang (`"habis"`, `"hampir"`, atau `"tersedia"`) dari satu fungsi pusat agar ambang stok tidak ditulis berulang. |
| **Perulangan (`for`)** | `src/utils/hitung.js` (`hitungTotal`) | Menelusuri setiap item di dalam keranjang untuk menjumlahkan `harga * jumlah`. |
| **Perulangan (`for` bersarang)** | `src/utils/hitung.js` (`hitungBarangTerlaris`) | Menelusuri setiap transaksi dan seluruh item di dalamnya untuk mengakumulasi total unit terjual per kode barang. |
| **Array / List** | `src/pages/Kasir.jsx` (`barangTersaring`) | Menggunakan metode `.filter()` pada array `state.barang` untuk menampilkan barang yang nama atau kodenya cocok dengan kata kunci pencarian. |
| **Array / List** | `src/pages/Riwayat.jsx` (`transaksiTersaring`, `hitungJumlahUnit`) | Menggunakan `.sort()`, `.filter()`, dan `.reduce()` untuk mengurutkan transaksi terbaru, menyaring data, dan menjumlahkan unit barang. |
| **Fungsi** | `src/utils/hitung.js` (`hitungDiskon`, `hitungTotalBayar`, `hitungKembalian`) | Fungsi murni yang menerima angka sebagai parameter dan mengembalikan hasil perhitungan tanpa mengubah data di luar dirinya. |
| **Fungsi** | `src/context/KasirContext.jsx` (`prosesBayar`, `validasiBarang`) | Fungsi terstruktur yang memvalidasi input, memanggil fungsi hitung, menyusun objek transaksi, lalu mengirim aksi ke reducer. |

---

## 2. Cuplikan Kode Kunci (Asli dari Project)

### a. `hitungTotal` — `src/utils/hitung.js` (baris 5–13)

```js
export function hitungTotal(items = []) {
  let total = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const harga = item.hargaSatuan !== undefined ? item.hargaSatuan : item.harga;
    total += Number(harga || 0) * Number(item.jumlah || 0);
  }
  return total;
}
```

- **Baris 5–6**: Menerima daftar `items` (default array kosong) dan menyiapkan penampung `total = 0`.
- **Baris 7–8**: Mengulang setiap elemen array `items` satu per satu.
- **Baris 9**: Mengambil `hargaSatuan` (dari keranjang) atau `harga` jika properti `hargaSatuan` tidak ada.
- **Baris 10–12**: Menambahkan hasil kali harga dengan jumlah ke `total`, lalu mengembalikan hasil akhirnya.

### b. `hitungPersenDiskon` — `src/utils/hitung.js` (baris 22–31)

```js
export function hitungPersenDiskon(total) {
  if (total >= 250000) {
    return 10;
  } else if (total >= 100000) {
    return 5;
  } else if (total >= 50000) {
    return 3;
  }
  return 0;
}
```

- **Baris 23–24**: Jika total belanja minimal Rp 250.000, pelanggan mendapat diskon `10%`.
- **Baris 25–28**: Jika belum mencapai 250.000, diperiksa berurutan untuk batas Rp 100.000 (`5%`) dan Rp 50.000 (`3%`).
- **Baris 30**: Jika di bawah Rp 50.000, tidak ada diskon (`0%`). Urutan pengecekan dimulai dari nilai terbesar agar kondisi yang lebih tinggi tidak tertutup oleh kondisi lebih kecil.

### c. `hitungKembalian` — `src/utils/hitung.js` (baris 52–54)

```js
export function hitungKembalian(uangDibayar, totalBayar) {
  return uangDibayar - totalBayar;
}
```

- **Baris 52–54**: Mengurangi `uangDibayar` dengan `totalBayar`. Jika hasilnya positif berarti ada kembalian; jika negatif berarti uang pelanggan masih kurang.

### d. `prosesBayar` (Validasi) — `src/context/KasirContext.jsx` (baris 279–293)

```js
  const prosesBayar = (uangDibayar) => {
    // 1. Validasi keranjang tidak kosong
    if (state.keranjang.length === 0) {
      return { ok: false, pesan: 'Keranjang masih kosong.' };
    }

    // 2. Validasi nominal uang dibayar valid (> 0)
    const nominalUang = Number(uangDibayar);
    if (!Number.isFinite(nominalUang) || nominalUang <= 0) {
      return { ok: false, pesan: 'Masukkan nominal uang yang valid.' };
    }

    // 3. Hitung total, diskon, total bayar, dan kembalian memakai fungsi di utils/hitung.js
    const total = hitungTotal(state.keranjang);
    const persenDiskon = hitungPersenDiskon(total);
```

- **Baris 281–283**: Menolak pembayaran jika keranjang masih kosong.
- **Baris 286–289**: Memastikan `uangDibayar` berupa angka yang valid dan lebih besar dari `0`.
- **Baris 292–293**: Memanggil fungsi murni dari `utils/hitung.js` agar rumus uang tidak ditulis ulang.

### e. `prosesBayar` (Pembuatan Transaksi) — `src/context/KasirContext.jsx` (baris 327–341)

```js
    const transaksiBaru = {
      nomor,
      tanggal: new Date().toISOString(),
      kasir: NAMA_KASIR,
      items: itemsTransaksi,
      total,
      persenDiskon,
      nilaiDiskon,
      totalBayar,
      uangDibayar: nominalUang,
      kembalian,
    };

    // 8. Dispatch ke reducer murni untuk menyimpan riwayat, mengurangi stok, dan mengosongkan keranjang
    dispatch({
```

- **Baris 327–338**: Membentuk objek transaksi lengkap berisi salinan item dan seluruh angka perhitungan. Salinan ini membuat struk lama tetap utuh walau harga barang diubah di kemudian hari.
- **Baris 341**: Mengirim objek `transaksiBaru` ke reducer lewat `dispatch` untuk memperbarui riwayat, mengurangi stok, dan mengosongkan keranjang secara bersamaan.

### f. Pencarian Barang di Halaman Kasir — `src/pages/Kasir.jsx` (baris 25–35)

```js
  const barangTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    if (!query) {
      return state.barang;
    }
    return state.barang.filter(
      (barang) =>
        barang.nama.toLowerCase().includes(query) ||
        barang.kode.toLowerCase().includes(query)
    );
  }, [state.barang, kataKunci]);
```

- **Baris 25**: Menggunakan `useMemo` agar penyaringan hanya dihitung ulang saat `state.barang` atau `kataKunci` berubah.
- **Baris 26–29**: Menghapus spasi tepi dan mengubah kata kunci ke huruf kecil; jika kosong, kembalikan semua barang.
- **Baris 30–34**: Menyaring barang yang nama **atau** kodenya mengandung kata kunci tersebut.

### g. `hitungBarangTerlaris` — `src/utils/hitung.js` (baris 75–89)

```js
export function hitungBarangTerlaris(transaksi = [], batas = 5) {
  const peta = {};

  for (let i = 0; i < transaksi.length; i += 1) {
    const items = transaksi[i].items || [];
    for (let j = 0; j < items.length; j += 1) {
      const item = items[j];
      if (!peta[item.kode]) {
        peta[item.kode] = {
          kode: item.kode,
          nama: item.nama,
          terjual: 0,
        };
      }
      peta[item.kode].terjual += Number(item.jumlah || 0);
```

- **Baris 76**: Menyiapkan objek `peta` untuk mengelompokkan total terjual berdasarkan `kode` barang.
- **Baris 78–81**: Perulangan bersarang membaca tiap transaksi lalu tiap item di dalamnya.
- **Baris 82–89**: Jika kode barang belum ada di `peta`, buat entri baru memakai nama dari salinan transaksi, lalu tambahkan `item.jumlah` ke `terjual`. Di baris berikutnya (93–95), nilai `peta` diurutkan dari terbesar dan dipotong sebanyak `batas` (default 5).

---

## 3. Istilah React dalam Bahasa Sederhana

- **Komponen**: Bagian tampilan yang dapat dipakai ulang seperti potongan balok Lego. Contohnya `KartuBarang` di `src/components/KartuBarang.jsx` yang menampilkan satu kartu produk, atau `StatCard` di `src/components/ui/StatCard.jsx` yang dipakai di Beranda, Riwayat, dan Daftar Barang.
- **State**: Data yang bisa berubah selama aplikasi dipakai dan otomatis memperbarui tampilan saat nilainya berubah. Contohnya `kataKunci` di `src/pages/Kasir.jsx` yang berubah setiap kali kasir mengetik di kolom pencarian.
- **Props**: Data atau fungsi yang dikirim dari komponen induk ke komponen anak. Contohnya halaman `Kasir.jsx` mengirim props `barang`, `jumlahDiKeranjang`, dan `onTambah` ke komponen `KartuBarang`.
- **Context**: Wadah penyimpanan data bersama agar semua halaman bisa mengakses data yang sama tanpa mengoper props berlapis-lapis. Contohnya `KasirContext` (`src/context/KasirContext.jsx`) dan `ThemeContext` (`src/context/ThemeContext.jsx`).
- **Reducer**: Fungsi pusat yang mengatur cara perubahan state berdasarkan jenis aksi (`action.type`) secara terprediksi. Contohnya `kasirReducer` di `src/context/KasirContext.jsx` yang menangani `TAMBAH_KE_KERANJANG`, `PROSES_BAYAR`, `UBAH_BARANG`, hingga `RESET_DATA`.
- **Routing**: Pengaturan alamat URL agar setiap alamat menampilkan halaman yang sesuai tanpa memuat ulang seluruh web. Contohnya konfigurasi `<Routes>` di `src/App.jsx` yang memetakan `/`, `/kasir`, `/riwayat`, `/barang`, dan `/struk/:nomor`.
- **`localStorage`**: Ruang penyimpanan kecil bawaan browser yang tetap menyimpan data walau halaman di-refresh. Contohnya fungsi `bacaStorage` dan `simpanStorage` di `src/utils/storage.js` yang menyimpan data barang, transaksi, dan tema dengan awalan kunci `kasirku:`.

---

## 4. Alur Data Satu Transaksi (Dari Klik "Tambah" hingga Struk Tampil)

1. **Kasir mengklik tombol "Tambah"** pada komponen `KartuBarang` (`src/components/KartuBarang.jsx`).
2. `KartuBarang` memanggil callback `handleTambahBarang(kode)` di `src/pages/Kasir.jsx`.
3. `Kasir.jsx` menjalankan `dispatch({ type: 'TAMBAH_KE_KERANJANG', payload: { kode, jumlah: 1 } })` ke `kasirReducer` di `src/context/KasirContext.jsx`.
4. `kasirReducer` memeriksa stok lalu memperbarui array `state.keranjang`. Perubahan ini langsung memperbarui tampilan `TabelKeranjang` dan `RingkasanBayar`.
5. `RingkasanBayar` (`src/components/RingkasanBayar.jsx`) memanggil `hitungTotal`, `hitungPersenDiskon`, `hitungDiskon`, `hitungTotalBayar`, dan `hitungKembalian` dari `src/utils/hitung.js` untuk menampilkan ringkasan serta kembalian secara langsung saat kasir mengisi nominal uang.
6. **Kasir mengklik tombol "Bayar"** (atau menekan `Enter`). `RingkasanBayar` memanggil `prosesBayar(uangDibayar)` dari `src/context/KasirContext.jsx`.
7. `prosesBayar` memvalidasi keranjang, nominal uang, kecukupan uang, dan stok barang; menghitung angka final dengan `utils/hitung.js`; membuat nomor struk (`TRX-0001`, dst.); lalu mengirim aksi `PROSES_BAYAR` ke `kasirReducer`.
8. `kasirReducer` menambahkan transaksi baru di awal `state.transaksi`, mengurangi `stok` barang terkait di `state.barang`, dan mengosongkan `state.keranjang`.
9. `useEffect` di `KasirProvider` otomatis menyimpan `state.barang` dan `state.transaksi` ke `localStorage` lewat `simpanStorage` (`src/utils/storage.js`).
10. `prosesBayar` mengembalikan `{ ok: true, nomor }`, lalu `RingkasanBayar` memanggil `navigate('/struk/' + hasil.nomor)` untuk membuka halaman `Struk.jsx`.
11. `Struk.jsx` (`src/pages/Struk.jsx`) membaca parameter `nomor` dengan `useParams()`, mengambil objek transaksi dari `state.transaksi`, dan menampilkannya lewat komponen `StrukView` (`src/components/StrukView.jsx`).

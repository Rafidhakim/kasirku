# KasirKu — Aplikasi Web Kasir Minimarket

**KasirKu** adalah aplikasi web kasir minimarket sederhana yang dibangun menggunakan React dan Vite tanpa backend maupun database eksternal. Aplikasi ini dirancang rapi, ringan, mudah dipelajari mahasiswa, dan mendukung mode terang serta mode gelap.

## Fitur Utama

- **Beranda**: sambutan kasir, tanggal dan jam berjalan setiap detik, ringkasan transaksi hari ini, stok hampir habis, pendapatan hari ini, serta grafik batang **Barang Terlaris** (filter `Hari Ini | Semua`).
- **Kasir (`/kasir`)**: pencarian barang berdasarkan nama atau kode, pengelolaan keranjang (tambah, ubah jumlah, hapus, kosongkan dengan modal konfirmasi), perhitungan diskon bertingkat otomatis (`3%`, `5%`, `10%`), petunjuk diskon berikutnya, input uang dibayar dengan pemisah ribuan dan tombol cepat, serta perhitungan kembalian secara langsung.
- **Struk (`/struk/:nomor`)**: tampilan kertas struk bergaya monospace yang siap dicetak (`@media print` berwarna hitam di atas putih, bahkan saat aplikasi dalam mode gelap).
- **Riwayat (`/riwayat`)**: daftar seluruh transaksi terbaru di atas, ringkasan statistik (jumlah transaksi, total pendapatan, total diskon), filter `Hari Ini | Semua`, dan pencarian nomor struk.
- **Daftar Barang (`/barang`)**: lihat, cari, filter status stok (`Tersedia`, `Hampir habis`, `Habis`), tambah, ubah, dan hapus barang dengan sinkronisasi otomatis ke keranjang.
- **Notifikasi Stok & Tema**: ikon lonceng di topbar untuk memantau barang hampir habis/habis, toggle `Light | Dark` yang tersimpan, serta tombol `RESET DATA` di sidebar.

## Teknologi yang Dipakai

| Teknologi | Alasan Penggunaan |
| --- | --- |
| **React 18** | Memecah tampilan menjadi komponen yang modular dan mudah dipelihara, dengan state management bawaan (`useState`, `useReducer`, `useContext`). |
| **Vite** | Build tool yang sangat cepat untuk development (`npm run dev`) dan bundling produksi (`npm run build`). |
| **React Router DOM (v6)** | Mengatur navigasi antar halaman (`/`, `/kasir`, `/riwayat`, `/barang`, `/struk/:nomor`, serta halaman 404) tanpa reload browser. |
| **Lucide React** | Kumpulan ikon vektor ringan dan konsisten untuk navigasi, tombol aksi, serta status stok. |
| **@fontsource/plus-jakarta-sans** | Memuat font Plus Jakarta Sans secara lokal sehingga tampilan tetap konsisten tanpa koneksi internet. |
| **CSS Modules + CSS Variables** | Mencegah bentrok nama kelas CSS antar komponen dan memudahkan pergantian tema terang/gelap lewat atribut `data-theme`. |

## Cara Menjalankan Lewat Terminal

Pastikan **Node.js** (disarankan versi 18 atau lebih baru) sudah terinstal.

```bash
cd kasirku
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan di terminal (biasanya `http://localhost:5173`).

Untuk membuat build produksi dan melihat pratinjaunya:

```bash
npm run build
npm run preview
```

## Cara Membuka dan Menjalankan di Visual Studio 2022

1. Pastikan workload **Node.js development** sudah terpasang di Visual Studio Installer dan **Node.js** sudah terinstal di komputer.
2. Buka Visual Studio 2022, pilih menu **File > Open > Folder...**, lalu pilih folder `kasirku`.
3. Buka terminal bawaan melalui menu **View > Terminal**.
4. Di terminal tersebut, jalankan perintah:
   ```powershell
   npm install
   npm run dev
   ```
5. Buka alamat lokal yang ditampilkan di terminal (misalnya `http://localhost:5173`) menggunakan browser.

## Penyimpanan Data & Reset Data

Seluruh data barang (`kasirku:barang`), riwayat transaksi (`kasirku:transaksi`), dan pilihan tema (`kasirku:theme`) disimpan di **`localStorage`** browser, sehingga data tetap bertahan meskipun halaman di-refresh atau browser ditutup.

Untuk mengembalikan daftar barang ke 10 data awal dan menghapus seluruh riwayat transaksi, klik tombol merah **RESET DATA** di bagian bawah sidebar lalu pilih **Ya, Reset**. Pilihan tema terang/gelap tidak ikut direset.

## Struktur Folder Singkat

```text
kasirku/
├── docs/                  # Panduan penjelasan kode, skenario demo, & ringkasan fitur
├── public/                # Aset statis (favicon SVG)
├── src/
│   ├── components/        # Komponen fitur (KartuBarang, TabelKeranjang, StrukView, dll.)
│   │   ├── layout/        # Kerangka aplikasi (Layout, Sidebar, Topbar)
│   │   └── ui/            # Komponen UI dasar (Card, StatCard, Button, Badge, Modal, Alert, EmptyState)
│   ├── context/           # ThemeContext & KasirContext (state global + localStorage)
│   ├── data/              # Data awal 10 barang (barangAwal.js)
│   ├── pages/             # Halaman utama (Beranda, Kasir, Riwayat, DaftarBarang, Struk)
│   ├── styles/            # Token desain (tokens.css) & gaya global/cetak (global.css)
│   ├── utils/             # Fungsi murni (hitung.js, format.js, storage.js)
│   ├── App.jsx            # Konfigurasi routing dan provider
│   ├── config.js          # Nama toko, nama kasir, alamat, & telepon
│   └── main.jsx           # Entry point React
├── index.html
├── package.json
└── vite.config.js
```

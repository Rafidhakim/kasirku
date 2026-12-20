# Ringkasan Fitur KasirKu

## Daftar Fitur

| Fitur | Halaman / Lokasi | File Utama | Status |
| --- | --- | --- | --- |
| Dashboard ringkasan & jam berjalan | Beranda (`/`) | `src/pages/Beranda.jsx` | Selesai |
| Grafik batang Barang Terlaris (filter Hari Ini / Semua) | Beranda (`/`) | `src/components/BarangTerlaris.jsx`, `src/utils/hitung.js` | Selesai |
| Pemilihan barang & pencarian nama/kode | Kasir (`/kasir`) | `src/pages/Kasir.jsx`, `src/components/KartuBarang.jsx` | Selesai |
| Pengelolaan keranjang (tambah, ubah qty, hapus, kosongkan) | Kasir (`/kasir`) | `src/components/TabelKeranjang.jsx`, `src/context/KasirContext.jsx` | Selesai |
| Diskon bertingkat otomatis (3%, 5%, 10%) & petunjuk diskon | Kasir (`/kasir`) | `src/components/RingkasanBayar.jsx`, `src/utils/hitung.js` | Selesai |
| Validasi pembayaran & perhitungan kembalian langsung | Kasir (`/kasir`) | `src/components/RingkasanBayar.jsx`, `src/context/KasirContext.jsx` | Selesai |
| Tampilan kertas struk & cetak struk (`@media print`) | Struk (`/struk/:nomor`) | `src/pages/Struk.jsx`, `src/components/StrukView.jsx`, `src/styles/global.css` | Selesai |
| Riwayat transaksi, statistik, filter waktu, & pencarian struk | Riwayat (`/riwayat`) | `src/pages/Riwayat.jsx` | Selesai |
| CRUD Daftar Barang & sinkronisasi otomatis ke keranjang | Daftar Barang (`/barang`) | `src/pages/DaftarBarang.jsx`, `src/components/FormBarang.jsx`, `src/context/KasirContext.jsx` | Selesai |
| Notifikasi lonceng untuk stok hampir habis & habis | Topbar (semua halaman) | `src/components/NotifikasiStok.jsx`, `src/components/layout/Topbar.jsx` | Selesai |
| Tema Terang / Gelap (tersimpan di `localStorage`) | Topbar (semua halaman) | `src/context/ThemeContext.jsx`, `src/styles/tokens.css` | Selesai |
| Reset Data dengan konfirmasi (tanpa mereset tema) | Sidebar (semua halaman) | `src/components/layout/Sidebar.jsx`, `src/context/KasirContext.jsx` | Selesai |
| Navigasi responsif (sidebar lipat & drawer mobile) | Layout (semua halaman) | `src/components/layout/Layout.jsx`, `src/components/layout/Sidebar.jsx` | Selesai |

---

## Batasan yang Diketahui

- **Penyimpanan hanya di browser**: data disimpan di `localStorage`, sehingga tidak tersinkron antar perangkat atau browser yang berbeda dan dapat hilang jika data situs browser dibersihkan.
- **Tanpa autentikasi / login**: aplikasi langsung terbuka untuk satu kasir yang dikonfigurasi di `src/config.js` tanpa sistem akun atau peran pengguna.
- **Tanpa backend dan database server**: seluruh proses transaksi berjalan di sisi klien (frontend).
- **Tanpa ekspor laporan**: belum tersedia fitur unduh laporan penjualan ke format CSV, Excel, atau PDF.

---

## Ide Pengembangan Lanjutan

1. **Integrasi Backend & Database**: menghubungkan aplikasi ke REST API dan database (misalnya PostgreSQL atau Supabase) agar data aman dan dapat diakses banyak kasir secara bersamaan.
2. **Autentikasi & Multi-Kasir**: menambahkan halaman login serta pemisahan hak akses antara Admin (kelola barang dan laporan) dan Kasir (transaksi).
3. **Pemindai Barcode**: mendukung input kode barang menggunakan barcode scanner USB atau kamera perangkat.
4. **Laporan & Ekspor Data**: menambahkan halaman laporan harian/bulanan lengkap dengan ekspor ke CSV/PDF.
5. **Metode Pembayaran Non-Tunai**: menambahkan pilihan pembayaran seperti QRIS atau kartu debit selain tunai.

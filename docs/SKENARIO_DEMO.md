# Skenario Demo & Panduan Screenshot KasirKu

Gunakan urutan langkah tetap di bawah ini saat mengambil screenshot untuk laporan maupun merekam video demo agar seluruh angka konsisten dari awal sampai akhir.

---

## Urutan Langkah Demo

### Langkah 1 — Reset Data & Kondisi Awal Beranda
- **Aksi**: Klik tombol merah **RESET DATA** di bagian bawah sidebar, lalu klik **Ya, Reset** pada modal konfirmasi. Pastikan berada di halaman **Beranda** (`/`).
- **Yang harus terlihat**: Banner navy `"Halo, DTM Rafid Hakim!"` dengan jam berjalan, ringkasan `"Hari ini terdapat 0 transaksi dengan pendapatan Rp 0."`, tiga StatCard (`0`, `0`, `Rp 0`), dan kartu **Barang Terlaris** menampilkan `"Belum ada penjualan."`.
- **Screenshot disarankan**: `01-beranda-awal.png`

### Langkah 2 — Transaksi 1 (Tanpa Diskon & Petunjuk Diskon)
- **Aksi**: Buka menu **Kasir** (`/kasir`). Ketik `"beras"` di kolom pencarian, klik **Tambah** pada **Beras 1 kg (`B001`)** sebanyak 2 kali. Hapus teks pencarian agar semua barang terlihat kembali. Ketik `30000` pada input **Uang Dibayar** (tampil `30.000`), lalu klik **Bayar**.
- **Yang harus terlihat**:
  - Sebelum klik Bayar: Total `Rp 28.000`, Diskon `(0%)` `Rp 0`, Total Bayar `Rp 28.000`, petunjuk biru `"Belanja Rp 22.000 lagi untuk diskon 3%."`, dan teks hijau `"Kembalian: Rp 2.000"`.
  - Setelah klik Bayar: berpindah ke `/struk/TRX-0001` menampilkan struk lengkap dengan Tunai `Rp 30.000` dan Kembalian `Rp 2.000`.
- **Screenshot disarankan**: `02-kasir-transaksi-1.png` (sebelum klik Bayar) dan `03-struk-trx-0001.png` (setelah klik Bayar)

### Langkah 3 — Transaksi 2 (Diskon 3%)
- **Aksi**: Klik **Transaksi Baru** (kembali ke `/kasir`). Tambahkan **3 × Telur 1 kg (`B004`)**. Klik tombol cepat **100.000**, lalu klik **Bayar**.
- **Yang harus terlihat**: Total `Rp 84.000`, Diskon `(3%)` `-Rp 2.520`, Total Bayar `Rp 81.480`, Kembalian `Rp 18.520`. Berpindah ke `/struk/TRX-0002`.
- **Screenshot disarankan**: `04-struk-trx-0002.png`

### Langkah 4 — Transaksi 3 (Diskon 5%)
- **Aksi**: Klik **Transaksi Baru**. Tambahkan **2 × Minyak Goreng 1 L (`B002`)** dan **3 × Telur 1 kg (`B004`)**. Ketik `150000` pada input **Uang Dibayar** (tampil `150.000`), lalu klik **Bayar**.
- **Yang harus terlihat**: Total `Rp 120.000`, Diskon `(5%)` `-Rp 6.000`, Total Bayar `Rp 114.000`, Kembalian `Rp 36.000`. Berpindah ke `/struk/TRX-0003`.
- **Screenshot disarankan**: `05-kasir-diskon-5-persen.png` (sebelum klik Bayar)

### Langkah 5 — Transaksi 4 (Diskon 10%)
- **Aksi**: Klik **Transaksi Baru**. Tambahkan **10 × Telur 1 kg (`B004`)** (ketik `10` pada kolom jumlah di tabel keranjang). Ketik `300000` pada input **Uang Dibayar** (tampil `300.000`), lalu klik **Bayar**.
- **Yang harus terlihat**: Total `Rp 280.000`, Diskon `(10%)` `-Rp 28.000`, Total Bayar `Rp 252.000` (petunjuk diskon tidak muncul karena sudah di tingkat tertinggi 10%), Kembalian `Rp 48.000`. Berpindah ke `/struk/TRX-0004`.
- **Screenshot disarankan**: `06-struk-trx-0004.png`

### Langkah 6 — Validasi Pembayaran
- **Aksi**: Klik **Transaksi Baru**.
  1. Saat keranjang kosong, langsung klik **Bayar**.
  2. Tambahkan **1 × Beras 1 kg (`B001`)** (`Rp 14.000`), ketik `10000` pada **Uang Dibayar**, lalu klik **Bayar**.
  3. Klik **Kosongkan Keranjang** lalu **Ya, Kosongkan** agar keranjang kembali bersih.
- **Yang harus terlihat**:
  - Kondisi 1: kotak Alert merah `"Keranjang masih kosong."`.
  - Kondisi 2: teks merah `"Uang kurang Rp 4.000"` dan kotak Alert merah `"Uang kurang Rp 4.000."`.
- **Screenshot disarankan**: `07-kasir-validasi-uang-kurang.png`

### Langkah 7 — Halaman Riwayat, Filter, & Pencarian
- **Aksi**: Buka menu **Riwayat** (`/riwayat`). Tunjukkan daftar transaksi, klik segmen **Hari Ini**, lalu ketik `"trx-0003"` di kolom pencarian nomor struk. Setelah selesai, kosongkan pencarian dan kembalikan ke **Semua**.
- **Yang harus terlihat**:
  - Pada kondisi **Semua** / **Hari Ini**: 3 StatCard menampilkan **4** transaksi, Total Pendapatan **Rp 475.480**, Total Diskon **Rp 36.520**; tabel terurut terbaru di atas (`TRX-0004` sampai `TRX-0001`).
  - Saat mencari `"trx-0003"`: hanya baris `TRX-0003` yang tampil dan StatCard berubah menjadi `1`, `Rp 114.000`, `Rp 6.000`.
- **Screenshot disarankan**: `08-riwayat-transaksi.png`

### Langkah 8 — Daftar Barang & Notifikasi Stok Menipis
- **Aksi**: Buka menu **Daftar Barang** (`/barang`). Klik ikon pensil (**Ubah**) pada **Kopi Sachet (`B006`)**, ubah **Stok** menjadi `3`, lalu klik **Simpan**. Setelah itu klik ikon lonceng di topbar.
- **Yang harus terlihat**:
  - StatCard **Stok Hampir Habis** menjadi `1`, status **Kopi Sachet** berubah menjadi badge kuning `"Hampir habis"`.
  - Di pojok kanan ikon lonceng muncul badge merah `1`. Saat lonceng diklik, panel notifikasi menampilkan **Kopi Sachet** (`Sisa 3`) dan tautan `"Kelola stok"`.
  - Stok akhir barang yang bertransaksi: **Beras 1 kg** = `48`, **Minyak Goreng 1 L** = `38`, **Telur 1 kg** = `14`, **Kopi Sachet** = `3`.
- **Screenshot disarankan**: `09-daftar-barang-notifikasi.png`

### Langkah 9 — Beranda dengan Data & Barang Terlaris
- **Aksi**: Buka menu **Beranda** (`/`).
- **Yang harus terlihat**:
  - Banner menampilkan `"Hari ini terdapat 4 transaksi dengan pendapatan Rp 475.480."`.
  - StatCard: Transaksi Hari Ini `4`, Stok Hampir Habis `1`, Pendapatan Hari Ini `Rp 475.480`.
  - Kartu **Barang Terlaris**: `#1 Telur 1 kg (16 terjual)`, `#2 Minyak Goreng 1 L (2 terjual)`, `#3 Beras 1 kg (2 terjual)` dengan batang horizontal proporsional (keduanya seri di 2 unit, transaksi terbaru tampil lebih dulu).
- **Screenshot disarankan**: `10-beranda-terisi.png`

### Langkah 10 — Mode Gelap (Dark Mode)
- **Aksi**: Klik tombol **Dark** pada toggle `Light | Dark` di topbar (bisa di Beranda atau halaman Kasir).
- **Yang harus terlihat**: Latar berubah menjadi biru gelap (`#0B1426`), kartu menjadi `#14213D`, teks terang kontras dan mudah dibaca.
- **Screenshot disarankan**: `11-mode-gelap.png`

### Langkah 11 — Tunjukkan Kode Sumber (Untuk Video)
- **Aksi**: Buka editor kode (Visual Studio 2022 / VS Code) dan tampilkan dua bagian kode utama:
  1. `src/utils/hitung.js` — fungsi `hitungPersenDiskon` dan `hitungTotal`.
  2. `src/context/KasirContext.jsx` — fungsi `prosesBayar`.

---

## Daftar Screenshot untuk Laporan Soal 2

| Nama File | Halaman | Yang Harus Terlihat |
| --- | --- | --- |
| `01-beranda-awal.png` | Beranda (`/`) | Banner sambutan, jam berjalan, statistik awal `0`, dan Barang Terlaris kosong. |
| `02-kasir-transaksi-1.png` | Kasir (`/kasir`) | Pencarian barang, 2 Beras di keranjang (`Rp 28.000`), petunjuk diskon `Rp 22.000`, dan kembalian live `Rp 2.000`. |
| `03-struk-trx-0001.png` | Struk (`/struk/TRX-0001`) | Kertas struk monospace lengkap beserta tombol Cetak Struk, Transaksi Baru, dan Lihat Riwayat. |
| `04-struk-trx-0002.png` | Struk (`/struk/TRX-0002`) | Struk dengan diskon 3% (`-Rp 2.520`) dan total bayar `Rp 81.480`. |
| `05-kasir-diskon-5-persen.png` | Kasir (`/kasir`) | Keranjang multi-item (2 Minyak + 3 Telur), diskon 5% (`-Rp 6.000`), dan kembalian `Rp 36.000`. |
| `06-struk-trx-0004.png` | Struk (`/struk/TRX-0004`) | Struk dengan diskon maksimal 10% (`-Rp 28.000`) dan total bayar `Rp 252.000`. |
| `07-kasir-validasi-uang-kurang.png` | Kasir (`/kasir`) | Pesan validasi inline berwarna merah saat nominal uang kurang dari total bayar. |
| `08-riwayat-transaksi.png` | Riwayat (`/riwayat`) | 4 transaksi terurut terbaru, StatCard (`4`, `Rp 475.480`, `Rp 36.520`), filter, dan pencarian. |
| `09-daftar-barang-notifikasi.png` | Daftar Barang (`/barang`) | Tabel stok terbaru, Kopi Sachet berstatus `"Hampir habis"`, dan dropdown notifikasi lonceng terbuka. |
| `10-beranda-terisi.png` | Beranda (`/`) | StatCard terisi (`4`, `1`, `Rp 475.480`) dan grafik batang Barang Terlaris (Telur 16, Beras 2, Minyak Goreng 2). |
| `11-mode-gelap.png` | Beranda / Kasir | Tampilan mode gelap yang rapi dengan kontras teks terbaca. |

---

## Kerangka Narasi Video Demo (3–5 Menit)

| Bagian | Estimasi Waktu | Poin yang Disampaikan |
| --- | --- | --- |
| **1. Pembukaan** | 0:00 – 0:30 | Perkenalan diri, nama aplikasi (**KasirKu**), tujuan aplikasi (kasir minimarket berbasis web dengan React + Vite tanpa backend), dan gambaran singkat menu di sidebar. |
| **2. Demo Alur Utama** | 0:30 – 2:30 | Jalankan transaksi dari Kasir (cari barang, tambah ke keranjang, tunjukkan diskon otomatis & validasi uang kurang, bayar hingga struk `TRX-0001`–`TRX-0004`), buka Riwayat (filter & cari), ubah stok di Daftar Barang untuk memicu notifikasi lonceng, cek Barang Terlaris di Beranda, dan tunjukkan mode gelap. |
| **3. Penjelasan Kode** | 2:30 – 3:45 | Tampilkan `utils/hitung.js` (percabangan `hitungPersenDiskon` dan perulangan `hitungTotal`) serta `KasirContext.jsx` (`prosesBayar` yang memvalidasi, mengurangi stok, menyimpan riwayat, dan meneruskan ke `localStorage`). |
| **4. Kendala & Solusi** | 3:45 – 4:15 | Ceritakan tantangan utama saat membangun aplikasi, misalnya menjaga agar harga/stok yang diubah di Daftar Barang tetap sinkron dengan keranjang aktif tanpa mengubah struk transaksi lama. |
| **5. Rencana Pengembangan & Penutup** | 4:15 – 4:45 | Sebutkan ide pengembangan lanjutan (login multi-kasir, database backend, ekspor laporan Excel/PDF, scan barcode) lalu tutup presentasi. |

# KasirKu — Aplikasi Web Kasir Minimarket (Full-Stack POS)

**KasirKu** adalah aplikasi web kasir minimarket (Point of Sale) full-stack yang dibangun dengan **React 18 + Vite** di sisi frontend dan **Node.js + Express + SQLite** di sisi backend. Aplikasi ini dirancang menyerupai sistem kasir minimarket modern—mendukung USB HID Barcode Scanner, lookup produk otomatis, manajemen stok & barang masuk, manajemen pengguna berbasis peran, serta laporan operasional dan keuangan dengan ekspor Excel profesional.

---

## Fitur Utama

### Autentikasi & Hak Akses (Admin & Kasir)
- **Login & Sesi Aman (`/login`)**: autentikasi menggunakan **JWT** yang disimpan di cookie `httpOnly` (`sameSite: lax`), hashing password dengan **bcrypt**, proteksi `Origin` (anti-CSRF), header keamanan **Helmet**, serta **rate limit** percobaan login.
- **Pembatasan Peran**:
  - **Admin**: akses penuh ke seluruh halaman (`Beranda`, `Kasir`, `Riwayat`, `Daftar Barang`, `Barang Masuk`, `Laporan`, `Manajemen Pengguna`).
  - **Kasir**: akses ke `Beranda`, `Kasir`, `Riwayat`, dan `Struk` (tanpa informasi harga beli/modal).
- **Ganti Password Mandiri**: tersedia melalui menu pengguna di topbar.

### Operasional Kasir (POS)
- **Beranda (`/`)**: sambutan pengguna aktif, tanggal & jam berjalan (WIB), ringkasan transaksi dan pendapatan hari ini, grafik batang **Barang Terlaris** (`Hari Ini | Semua`), serta panel **Notifikasi Stok** di topbar untuk barang hampir habis/habis.
- **Kasir (`/kasir`)**:
  - **USB HID Barcode Scanner** (keyboard wedge): scan barcode kemasan langsung menambah produk ke keranjang; pemindaian berulang otomatis menambah kuantitas.
  - Pencarian produk manual berdasarkan nama atau kode, pengelolaan keranjang, perhitungan diskon bertingkat otomatis (`≥ Rp 50.000 → 3%`, `≥ Rp 100.000 → 5%`, `≥ Rp 250.000 → 10%`), petunjuk nominal menuju diskon berikutnya, dan tombol nominal bayar cepat.
  - Validasi harga, diskon, total bayar, dan pengurangan stok dijalankan secara **atomik di server**.
- **Struk (`/struk/:nomor`)**: tampilan struk bergaya kertas kasir (monospace) yang siap dicetak (`@media print` hitam di atas putih, mengabaikan mode gelap) berdasarkan snapshot data saat transaksi.
- **Riwayat Transaksi (`/riwayat`)**: daftar transaksi terbaru, ringkasan statistik, filter `Hari Ini | Semua`, dan pencarian nomor struk.

### Manajemen Stok & Produk (Khusus Admin)
- **Daftar Barang (`/barang`)**: kelola produk (kode otomatis `B001`, nama, barcode unik, harga beli, harga jual, stok), filter status stok (`Tersedia`, `Hampir habis`, `Habis`), dan *soft delete* agar riwayat transaksi lama tetap utuh.
- **Barcode Lookup Otomatis**: saat menambah/mengubah produk dengan memindai barcode, backend otomatis mencari info produk dari **Open Food Facts**, **Open Beauty Facts**, dan **Open Products Facts** (dilengkapi cache TTL) untuk mengisi form produk secara otomatis.
- **Barang Masuk (`/barang-masuk`)**: pencatatan restock barang dengan dukungan **USB HID Barcode Scanner**, pratinjau langsung perubahan stok dan total nilai pembelian, pembaruan stok & harga beli otomatis, serta riwayat barang masuk.

### Laporan, Ekspor Excel & Manajemen Pengguna (Khusus Admin)
- **Laporan (`/laporan`)**: empat jenis laporan operasional & keuangan berdasarkan zona waktu **WIB (UTC+7)** untuk periode **Mingguan** (Senin–Minggu) dan **Bulanan**:
  1. **Barang Masuk**
  2. **Barang Keluar**
  3. **Omzet** (penjualan kotor, diskon transaksi, omzet bersih, rata-rata transaksi)
  4. **Keuntungan** (menggunakan snapshot historis `transaksi_item.harga_beli` sebagai HPP, lengkap dengan persentase margin)
- **Ekspor Excel Profesional (`.xlsx`)**: dihasilkan di server dengan **ExcelJS**, terdiri dari **2 worksheet** (`Ringkasan <Jenis>` dan `Detail <Jenis>`) yang dilengkapi identitas laporan, header tabel navy, zebra striping, border tipis, *freeze panes*, *autoFilter*, format angka/Rupiah/persen/tanggal native Excel, rekonsiliasi diskon, serta pengaturan halaman cetak (portrait/landscape & print area).
- **Manajemen Pengguna (`/pengguna`)**: tambah, cari, edit, reset password (otomatis menginvalidasi sesi lama), dan aktifkan/nonaktifkan akun karyawan, dilengkapi perlindungan agar akun Admin aktif terakhir tidak dapat dinonaktifkan atau diturunkan perannya.

### Tampilan & Kenyamanan
- **Mode Terang & Gelap**: toggle `Light | Dark` di topbar (tersimpan di `localStorage` pada key `kasirku:theme`).
- **Responsif**: sidebar dapat dilipat menjadi drawer di layar sempit.

---

## Teknologi yang Dipakai

### Frontend (`src/`)
| Teknologi | Kegunaan |
| --- | --- |
| **React 18** | Pembangunan antarmuka modular dengan `Context` dan hooks bawaan. |
| **Vite 6** | Dev server cepat dengan proxy `/api` ke backend dan bundling produksi. |
| **React Router DOM (v6)** | Routing SPA dengan proteksi rute berdasarkan status login dan peran. |
| **Lucide React** | Ikon vektor yang ringan dan konsisten. |
| **@fontsource/plus-jakarta-sans** | Font lokal Plus Jakarta Sans (weight 400–800). |
| **CSS Modules + CSS Variables** | Styling terisolasi dan sistem tema terang/gelap lewat atribut `data-theme`. |

### Backend (`server/`)
| Teknologi | Kegunaan |
| --- | --- |
| **Node.js (>= 20) & Express** | REST API server (ESM) dengan arsitektur berlapis (`routes` → `services` → `db`). |
| **SQLite (`better-sqlite3`)** | Database lokal cepat tanpa ORM, menggunakan *prepared statements* dan mode WAL. |
| **bcryptjs & jsonwebtoken** | Hashing password dan token sesi JWT di dalam cookie `httpOnly`. |
| **helmet, cors, cookie-parser, express-rate-limit** | Keamanan HTTP header, CORS, pembacaan cookie, dan pembatasan percobaan login. |
| **ExcelJS** | Pembuatan berkas laporan Excel (`.xlsx`) multi-sheet berformat profesional. |
| **Node Test Runner (`node:test`)** | Pengujian otomatis backend tanpa dependensi uji tambahan. |

---

## Cara Install dan Menjalankan

Pastikan **Node.js versi 20 atau lebih baru** sudah terinstal.

### 1. Instalasi Dependensi & Inisialisasi Database
```powershell
cd kasirku
npm install
npm --prefix server install
Copy-Item server\.env.example server\.env
npm --prefix server run seed
```

### 2. Menjalankan Frontend & Backend Bersamaan
```powershell
npm run dev:all
```
- Frontend berjalan di `http://localhost:5173`
- Backend API berjalan di `http://localhost:3001` (otomatis diproksi melalui `/api`)

### 3. Build Produksi & Pengujian
```powershell
# Build frontend produksi
npm run build
npm run preview

# Jalankan seluruh pengujian backend (34 tes di 8 suite)
npm --prefix server test
```

### Menjalankan di Visual Studio 2022
1. Pastikan workload **Node.js development** terpasang dan **Node.js >= 20** sudah terinstal.
2. Pilih **File > Open > Folder...** lalu buka folder `kasirku`.
3. Buka terminal dari **View > Terminal**, jalankan langkah instalasi & seed di atas, lalu jalankan `npm run dev:all`.
4. Buka `http://localhost:5173` di browser.

---

## Akun Bawaan (Hasil Seed)

| Username | Password | Nama | Peran |
| --- | --- | --- | --- |
| `admin` | `Admin#12345` | Admin Toko | `admin` |
| `rafid.hakim` | `password` | DTM Rafid Hakim | `kasir` |

> Disarankan segera mengganti password bawaan setelah login melalui menu pengguna di pojok kanan atas (**Ganti Password**) atau halaman **Manajemen Pengguna**.

---

## Struktur Folder

```text
kasirku/
├── docs/                        # Dokumentasi kode, skenario demo, & ringkasan fitur
├── public/                      # Aset statis (favicon SVG)
├── src/                         # Frontend React + Vite
│   ├── api/                     # Klien HTTP (/api/...) dan penanganan galat/sesi
│   ├── components/              # Komponen fitur (Kasir, Barcode, Struk, Form, Modal, dll.)
│   │   ├── layout/              # Layout, Sidebar, Topbar, MenuPengguna
│   │   └── ui/                  # Card, StatCard, Button, Badge, Modal, Alert, EmptyState
│   ├── context/                 # ThemeContext, AuthContext, KasirContext
│   ├── pages/                   # Login, Beranda, Kasir, Riwayat, Struk, DaftarBarang, BarangMasuk, Laporan, ManajemenPengguna
│   ├── styles/                  # Token desain (tokens.css) & gaya global/cetak (global.css)
│   ├── utils/                   # Fungsi hitung, format Rupiah/tanggal WIB, & storage tema
│   ├── App.jsx                  # Konfigurasi routing & RuteTerlindungi
│   ├── config.js                # Identitas toko (nama, alamat, telepon)
│   └── main.jsx                 # Entry point React
├── server/                      # Backend Express + SQLite
│   ├── data/                    # File database SQLite (diabaikan git)
│   ├── src/
│   │   ├── db/                  # Koneksi, skema, migrasi, & seluruh repository SQL
│   │   ├── middleware/          # Auth JWT, cek peran, cek Origin, error handler
│   │   ├── routes/              # auth, barang, transaksi, barangMasuk, laporan, pengguna
│   │   ├── services/            # Logika bisnis, validasi, barcode lookup, & generator Excel
│   │   ├── scripts/             # Script seed idempotent (seed.js)
│   │   └── utils/               # Helper hitung, format, & waktu WIB
│   ├── test/                    # 8 suite pengujian otomatis (34 tes)
│   ├── README.md                # Dokumentasi detail REST API & skema database
│   └── package.json
├── index.html
├── package.json
└── vite.config.js
```

Dokumentasi detail endpoint REST API, skema tabel SQLite, dan contoh uji `curl` tersedia di [server/README.md](file:///c:/Users/RafidGoodman/Website%20Kasir/kasirku/server/README.md).

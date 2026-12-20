# KasirKu Server (Backend REST API)

Backend REST API untuk aplikasi **KasirKu** menggunakan **Node.js (>= 20)**, **Express**, dan **SQLite (`better-sqlite3`)** tanpa ORM.

## Cara Install dan Menjalankan

```powershell
cd server
npm install
Copy-Item .env.example .env
npm run seed
npm run dev
```

Server berjalan di `http://localhost:3001` (sesuai `PORT` di `.env`).

Untuk menjalankan pengujian otomatis:

```powershell
npm test
```

## Akun Awal (Seed)

Perintah `npm run seed` bersifat **idempotent** (aman dijalankan berulang kali tanpa menggandakan data). Akun bawaan yang dibuat saat database masih kosong:

| Username | Nama | Peran | Password Awal |
| --- | --- | --- | --- |
| `admin` | Admin Toko | `admin` | `Admin#12345` |
| `rafid.hakim` | DTM Rafid Hakim | `kasir` | `password` |

> **Peringatan**: Segera ganti password awal melalui `POST /api/auth/ganti-password` atau atur `SEED_ADMIN_PASSWORD` dan `SEED_KASIR_PASSWORD` sebelum menjalankan seed.

Untuk mengosongkan dan mengisi ulang database saat development (bukan production):

```powershell
node src/scripts/seed.js --fresh
```

## Daftar Endpoint API

| Metode | Jalur | Peran | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/api/kesehatan` | Publik | Cek status server (`{ status: "ok" }`) |
| `POST` | `/api/auth/login` | Publik | Login dan pasang cookie sesi `kasirku_sesi` |
| `POST` | `/api/auth/logout` | Semua | Hapus cookie sesi |
| `GET` | `/api/auth/saya` | Login | Ambil profil pengguna yang sedang login |
| `POST` | `/api/auth/ganti-password` | Login | Ganti password akun sendiri |
| `GET` | `/api/barang` | Login | Daftar barang aktif (`hargaBeli` hanya untuk admin) |
| `GET` | `/api/barang/barcode/:barcode` | Login | Cari satu barang aktif berdasarkan barcode (`hargaBeli` hanya untuk admin) |
| `GET` | `/api/barang/barcode/:barcode/lookup` | Admin | Lookup informasi produk dari database eksternal (Open Food/Beauty/Products Facts) dengan cache TTL |
| `POST` | `/api/barang` | Admin | Tambah barang baru (kode otomatis `B011`, dst., dukung `barcode` opsional) |
| `PUT` | `/api/barang/:kode` | Admin | Ubah data barang aktif |
| `DELETE` | `/api/barang/:kode` | Admin | Soft delete barang (`aktif = 0`) |
| `POST` | `/api/transaksi` | Admin, Kasir | Simpan transaksi penjualan & kurangi stok (atomik) |
| `GET` | `/api/transaksi` | Login | Daftar riwayat transaksi (query `dari`, `sampai`, `q`) |
| `GET` | `/api/transaksi/:nomor` | Login | Detail satu struk transaksi |
| `POST` | `/api/barang-masuk` | Admin | Catat barang masuk, tambah stok, & perbarui harga beli |
| `GET` | `/api/barang-masuk` | Admin | Daftar riwayat barang masuk (query `dari`, `sampai`) |
| `GET` | `/api/laporan/:jenis` | Admin | Pratinjau laporan JSON (`barang-masuk`, `barang-keluar`, `omset`, `keuntungan`) |
| `GET` | `/api/laporan/:jenis/ekspor` | Admin | Unduh laporan dalam format Excel (`.xlsx`, 2 lembar profesional: `Ringkasan <Jenis>` & `Detail <Jenis>`) |
| `GET` | `/api/pengguna` | Admin | Daftar seluruh akun pengguna (mendukung `?q=`) tanpa `password_hash` |
| `POST` | `/api/pengguna` | Admin | Tambah akun pengguna baru (`admin` / `kasir`) |
| `PUT` | `/api/pengguna/:id` | Admin | Ubah nama, username, dan role pengguna (melindungi admin terakhir) |
| `PATCH` | `/api/pengguna/:id/status` | Admin | Aktifkan / nonaktifkan akun (melindungi admin terakhir & akun sendiri) |
| `PATCH` | `/api/pengguna/:id/password` | Admin | Reset password akun pengguna & membatalkan sesi lama |

## Definisi Laporan

Seluruh batas periode (`mingguan` Senin–Minggu dan `bulanan` tanggal 1 s.d. akhir bulan) serta pengelompokan harian dihitung menurut zona waktu **WIB (UTC+7)**.

- **Barang Masuk**: ringkasan jumlah catatan, total unit masuk, dan total nilai pembelian (`jumlah × hargaBeli`), dilengkapi rekap per barang dan detail transaksi masuk.
- **Barang Keluar**: ringkasan jumlah transaksi, total unit keluar, dan penjualan kotor (jumlah `subtotal` item sebelum diskon). Diskon tidak dialokasikan ke masing-masing item; potongan diskon dilaporkan pada laporan **Omset**.
- **Omset**: ringkasan penjualan kotor, total diskon, omset bersih (`totalBayar`), dan rata-rata per transaksi, dengan rekap harian penuh (hari tanpa transaksi bernilai `0`).
- **Keuntungan**: omset bersih dikurangi **HPP** (`SUM(harga_beli × jumlah)` dari salinan saat transaksi), beserta persentase margin (`keuntungan / omsetBersih × 100`, dibulatkan 1 desimal).

## Ringkasan Skema Tabel SQLite

- **`pengguna`**: `id`, `username` (unik), `nama`, `peran` (`admin`/`kasir`), `password_hash`, `aktif`, `dibuat_pada`.
- **`barang`**: `kode` (PK), `nama` (unik case-insensitive untuk barang aktif), `harga_beli`, `harga_jual`, `stok`, `aktif`.
- **`transaksi`**: `nomor` (PK, `TRX-0001`), `tanggal` (ISO UTC), `pengguna_id`, `total`, `persen_diskon`, `nilai_diskon`, `total_bayar`, `uang_dibayar`, `kembalian`.
- **`transaksi_item`**: `id`, `transaksi_nomor`, `kode`, `nama`, `harga_satuan`, `harga_beli`, `jumlah`, `subtotal` (salinan saat transaksi).
- **`barang_masuk`**: `id`, `tanggal` (`YYYY-MM-DD` WIB), `kode`, `nama`, `jumlah`, `harga_beli`, `catatan`, `pengguna_id`, `dibuat_pada`.

## Contoh Uji dengan `curl.exe` di PowerShell Windows

Login sebagai admin dan simpan cookie ke file `cookie.txt`:

```powershell
curl.exe -i -c cookie.txt -H "Content-Type: application/json" -d '{\"username\":\"admin\",\"password\":\"Admin#12345\"}' http://localhost:3001/api/auth/login
```

Ambil daftar barang memakai cookie yang tersimpan:

```powershell
curl.exe -b cookie.txt http://localhost:3001/api/barang
```

Catat transaksi penjualan:

```powershell
curl.exe -b cookie.txt -H "Content-Type: application/json" -d '{\"items\":[{\"kode\":\"B002\",\"jumlah\":2},{\"kode\":\"B004\",\"jumlah\":3}],\"uangDibayar\":150000}' http://localhost:3001/api/transaksi
```

Logout:

```powershell
curl.exe -b cookie.txt -c cookie.txt -X POST http://localhost:3001/api/auth/logout
```

## Catatan Keamanan

- Password di-hash dengan **bcrypt** (cost 10) dan tidak pernah dikirim ke respons API maupun log.
- Sesi menggunakan **JWT** (berlaku 8 jam) dalam cookie `httpOnly` (`sameSite: lax`, `secure` di production).
- Login dilindungi **rate limit** (maksimal 10 percobaan gagal per 15 menit per IP) dan pesan gagal yang seragam.
- Header keamanan menggunakan **helmet**, CORS dibatasi pada `CORS_ORIGIN` dengan `credentials: true`, body JSON dibatasi `100kb`, serta pengecekan `Origin` untuk mencegah CSRF.
- Seluruh query SQL berada di `src/db/` menggunakan prepared statement berparameter.
- Server adalah satu-satunya sumber kebenaran harga, diskon, total bayar, dan stok; tidak ada endpoint reset data atau hapus transaksi.

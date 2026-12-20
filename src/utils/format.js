const formatterAngka = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

const formatterTanggal = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const formatterJam = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Memformat angka menjadi format Rupiah tanpa desimal, contoh: "Rp 15.000".
 */
export function formatRupiah(angka) {
  const nilai = Number(angka) || 0;
  const negatif = nilai < 0;
  const terformat = formatterAngka.format(Math.abs(Math.round(nilai)));
  return negatif ? `-Rp ${terformat}` : `Rp ${terformat}`;
}

/**
 * Memformat objek Date menjadi teks tanggal & jam lokal Indonesia,
 * contoh: "Minggu, 20 Desember 2026 · 19.30".
 */
export function formatTanggal(date) {
  const waktu = date instanceof Date ? date : new Date(date);
  const bagianTanggal = formatterTanggal.format(waktu);
  const bagianJam = formatterJam.format(waktu).replace(':', '.');
  return `${bagianTanggal} · ${bagianJam}`;
}

/**
 * Memeriksa apakah sebuah tanggal (ISO string atau Date) jatuh pada hari ini.
 * Dipakai bersama oleh Beranda dan Riwayat agar definisi "hari ini" selalu konsisten.
 */
export function samaDenganHariIni(isoString, pembanding = new Date()) {
  const tanggal = isoString instanceof Date ? isoString : new Date(isoString);
  if (Number.isNaN(tanggal.getTime())) {
    return false;
  }
  return (
    tanggal.getFullYear() === pembanding.getFullYear() &&
    tanggal.getMonth() === pembanding.getMonth() &&
    tanggal.getDate() === pembanding.getDate()
  );
}

/**
 * Satu sumber kebenaran untuk status ketersediaan stok barang:
 * - 0      -> "habis"
 * - 1..5   -> "hampir"
 * - > 5    -> "tersedia"
 */
export function statusStok(stok) {
  const jumlah = Number(stok) || 0;
  if (jumlah <= 0) {
    return 'habis';
  }
  if (jumlah <= 5) {
    return 'hampir';
  }
  return 'tersedia';
}

const formatterTanggalWib = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const formatterTanggalPendekUtc = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Mengembalikan tanggal berformat "YYYY-MM-DD" menurut zona waktu Asia/Jakarta (WIB),
 * tidak terpengaruh zona waktu perangkat pengguna.
 */
export function tanggalWIB(date = new Date()) {
  const waktu = date instanceof Date ? date : new Date(date);
  return formatterTanggalWib.format(waktu);
}

/**
 * Mengembalikan tanggal awal bulan berjalan ("YYYY-MM-01") menurut zona waktu WIB.
 */
export function awalBulanWIB(date = new Date()) {
  return `${tanggalWIB(date).slice(0, 7)}-01`;
}

/**
 * Memformat string tanggal "YYYY-MM-DD" menjadi format pendek Indonesia,
 * contoh: "2026-12-20" -> "20 Des 2026", tanpa pergeseran zona waktu.
 */
export function formatTanggalPendek(tanggalIsoPendek) {
  if (
    typeof tanggalIsoPendek !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggalIsoPendek)
  ) {
    return tanggalIsoPendek || '-';
  }
  const [tahun, bulan, hari] = tanggalIsoPendek.split('-').map(Number);
  const utcDate = new Date(Date.UTC(tahun, bulan - 1, hari));
  return formatterTanggalPendekUtc.format(utcDate);
}

/**
 * Mengembalikan bulan berjalan berformat "YYYY-MM" menurut WIB.
 */
export function bulanWIB(date = new Date()) {
  return tanggalWIB(date).slice(0, 7);
}

/**
 * Menggeser tanggal "YYYY-MM-DD" sejumlah hari memakai aritmetika UTC agar tidak bergeser zona waktu.
 */
export function geserHari(ymd, selisihHari) {
  const [tahun, bulan, hari] = String(ymd).split('-').map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1, hari + selisihHari));
  const bln = String(hasil.getUTCMonth() + 1).padStart(2, '0');
  const tgl = String(hasil.getUTCDate()).padStart(2, '0');
  return `${hasil.getUTCFullYear()}-${bln}-${tgl}`;
}

/**
 * Menggeser bulan "YYYY-MM" sejumlah bulan memakai aritmetika UTC.
 */
export function geserBulan(ym, selisihBulan) {
  const [tahun, bulan] = String(ym).split('-').map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1 + selisihBulan, 1));
  const bln = String(hasil.getUTCMonth() + 1).padStart(2, '0');
  return `${hasil.getUTCFullYear()}-${bln}`;
}

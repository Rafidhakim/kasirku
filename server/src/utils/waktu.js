const NAMA_BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const formatterTanggalWib = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const formatterJamWib = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function pad2(angka) {
  return String(angka).padStart(2, '0');
}

function formatUtcDateYmd(dateUtc) {
  return `${dateUtc.getUTCFullYear()}-${pad2(dateUtc.getUTCMonth() + 1)}-${pad2(
    dateUtc.getUTCDate()
  )}`;
}

/**
 * Mengembalikan tanggal hari ini menurut zona waktu Asia/Jakarta (WIB)
 * dalam format "YYYY-MM-DD".
 */
export function tanggalHariIniWib(sekarang = new Date()) {
  return formatterTanggalWib.format(sekarang);
}

/**
 * Mengonversi string ISO UTC menjadi tanggal WIB ("YYYY-MM-DD").
 */
export function isoUtcKeTanggalWib(isoUtc) {
  return formatterTanggalWib.format(new Date(isoUtc));
}

/**
 * Mengonversi string ISO UTC menjadi jam WIB ("HH:mm").
 */
export function isoUtcKeJamWib(isoUtc) {
  return formatterJamWib.format(new Date(isoUtc));
}

/**
 * Memformat waktu sekarang menjadi teks lengkap WIB untuk lembar Ringkasan Excel.
 */
export function formatWaktuWibLengkap(sekarang = new Date()) {
  const ymd = tanggalHariIniWib(sekarang);
  const [tahun, bulan, hari] = ymd.split('-').map(Number);
  const jam = isoUtcKeJamWib(sekarang.toISOString());
  return `${hari} ${NAMA_BULAN_ID[bulan - 1]} ${tahun} ${jam} WIB`;
}

/**
 * Memeriksa apakah string berformat "YYYY-MM-DD" dan merupakan tanggal kalender yang valid.
 */
export function validFormatTanggal(teks) {
  if (typeof teks !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(teks)) {
    return false;
  }
  const [tahun, bulan, hari] = teks.split('-').map(Number);
  const uji = new Date(Date.UTC(tahun, bulan - 1, hari));
  return (
    uji.getUTCFullYear() === tahun &&
    uji.getUTCMonth() === bulan - 1 &&
    uji.getUTCDate() === hari
  );
}

/**
 * Memeriksa apakah string berformat "YYYY-MM" dengan bulan 01..12.
 */
export function validFormatBulan(teks) {
  if (typeof teks !== 'string' || !/^\d{4}-\d{2}$/.test(teks)) {
    return false;
  }
  const [, bulan] = teks.split('-').map(Number);
  return bulan >= 1 && bulan <= 12;
}

/**
 * Mengonversi tanggal WIB (YYYY-MM-DD) menjadi batas awal dan akhir hari dalam ISO UTC.
 */
export function batasAwalWibKeUtc(tanggalWib) {
  return new Date(`${tanggalWib}T00:00:00.000+07:00`).toISOString();
}

export function batasAkhirWibKeUtc(tanggalWib) {
  return new Date(`${tanggalWib}T23:59:59.999+07:00`).toISOString();
}

/**
 * Mengembalikan batas eksklusif [dari 00:00 WIB, sampai+1 hari 00:00 WIB) dalam ISO UTC
 * agar filter transaksi akurat tepat pada pergantian hari WIB (UTC+7).
 */
export function rentangWibEksklusifKeUtc(dari, sampai) {
  const [tahun, bulan, hari] = sampai.split('-').map(Number);
  const besokYmd = formatUtcDateYmd(new Date(Date.UTC(tahun, bulan - 1, hari + 1)));
  return {
    dariUtc: batasAwalWibKeUtc(dari),
    sampaiEksklusifUtc: batasAwalWibKeUtc(besokYmd),
  };
}

/**
 * Menghitung rentang tanggal (dari, sampai) dan label bahasa Indonesia
 * untuk periode mingguan (Senin-Minggu) atau bulanan (tanggal 1 s.d. akhir bulan, termasuk kabisat).
 */
export function hitungRentangPeriode({ periode, tanggal, bulan }) {
  if (periode === 'mingguan') {
    const [tahun, bln, hari] = tanggal.split('-').map(Number);
    const acuan = new Date(Date.UTC(tahun, bln - 1, hari));
    const hariDalamMinggu = acuan.getUTCDay(); // 0 = Minggu, 1 = Senin, ...
    const geserKeSenin = hariDalamMinggu === 0 ? -6 : 1 - hariDalamMinggu;

    const senin = new Date(Date.UTC(tahun, bln - 1, hari + geserKeSenin));
    const minggu = new Date(Date.UTC(tahun, bln - 1, hari + geserKeSenin + 6));

    const dari = formatUtcDateYmd(senin);
    const sampai = formatUtcDateYmd(minggu);

    const tglAwal = senin.getUTCDate();
    const blnAwal = senin.getUTCMonth();
    const thnAwal = senin.getUTCFullYear();
    const tglAkhir = minggu.getUTCDate();
    const blnAkhir = minggu.getUTCMonth();
    const thnAkhir = minggu.getUTCFullYear();

    let label;
    if (thnAwal === thnAkhir && blnAwal === blnAkhir) {
      label = `Minggu ${tglAwal}-${tglAkhir} ${NAMA_BULAN_ID[blnAwal]} ${thnAwal}`;
    } else if (thnAwal === thnAkhir) {
      label = `${tglAwal} ${NAMA_BULAN_ID[blnAwal]} - ${tglAkhir} ${NAMA_BULAN_ID[blnAkhir]} ${thnAwal}`;
    } else {
      label = `${tglAwal} ${NAMA_BULAN_ID[blnAwal]} ${thnAwal} - ${tglAkhir} ${NAMA_BULAN_ID[blnAkhir]} ${thnAkhir}`;
    }

    return { dari, sampai, label };
  }

  // Periode bulanan
  const [tahun, bln] = bulan.split('-').map(Number);
  const hariTerakhir = new Date(Date.UTC(tahun, bln, 0)).getUTCDate();
  const dari = `${tahun}-${pad2(bln)}-01`;
  const sampai = `${tahun}-${pad2(bln)}-${pad2(hariTerakhir)}`;
  const label = `${NAMA_BULAN_ID[bln - 1]} ${tahun}`;
  return { dari, sampai, label };
}

/**
 * Menghasilkan daftar seluruh tanggal "YYYY-MM-DD" secara berurutan dari `dari` sampai `sampai`.
 */
export function daftarTanggalDalamRentang(dari, sampai) {
  const [thnA, blnA, hrA] = dari.split('-').map(Number);
  const [thnB, blnB, hrB] = sampai.split('-').map(Number);

  const hasil = [];
  let cursor = Date.UTC(thnA, blnA - 1, hrA);
  const akhir = Date.UTC(thnB, blnB - 1, hrB);

  while (cursor <= akhir) {
    hasil.push(formatUtcDateYmd(new Date(cursor)));
    cursor += 24 * 60 * 60 * 1000;
  }

  return hasil;
}

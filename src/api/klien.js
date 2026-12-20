/**
 * Error khusus untuk menampung kode status HTTP dan pesan dari API server.
 */
export class GalatApi extends Error {
  constructor(status, pesan) {
    super(pesan);
    this.name = 'GalatApi';
    this.status = status;
    this.pesan = pesan;
  }
}

let penanganSesiBerakhir = null;

// Didaftarkan oleh AuthContext agar respons 401 otomatis memicu keluar sesi
export function aturPenanganSesiBerakhir(fn) {
  penanganSesiBerakhir = fn;
}

const PESAN_JARINGAN =
  'Tidak dapat terhubung ke server. Pastikan server berjalan.';

/**
 * Pembungkus fetch untuk seluruh komunikasi REST API KasirKu.
 * Menggunakan jalur relatif /api/... dengan cookie same-origin.
 */
export async function panggil(metode, jalur, badan) {
  const opsi = {
    method: metode,
    credentials: 'same-origin',
    headers: {},
  };

  if (badan !== undefined) {
    opsi.headers['Content-Type'] = 'application/json';
    opsi.body = JSON.stringify(badan);
  }

  let res;
  try {
    res = await fetch(jalur, opsi);
  } catch {
    throw new GalatApi(0, PESAN_JARINGAN);
  }

  const teks = await res.text();
  let json = null;
  if (teks) {
    try {
      json = JSON.parse(teks);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    // Jika proxy Vite tidak bisa menghubungi backend, respons 5xx tidak berisi JSON dari server
    if (res.status >= 500 && !json) {
      throw new GalatApi(res.status, PESAN_JARINGAN);
    }

    // Status 401 di luar login menandakan sesi telah berakhir
    if (
      res.status === 401 &&
      jalur !== '/api/auth/login' &&
      typeof penanganSesiBerakhir === 'function'
    ) {
      penanganSesiBerakhir(jalur);
    }

    throw new GalatApi(
      res.status,
      json?.pesan || 'Terjadi kesalahan pada server.'
    );
  }

  return json;
}

export const apiAuth = {
  login: (kredensial) => panggil('POST', '/api/auth/login', kredensial),
  logout: () => panggil('POST', '/api/auth/logout'),
  saya: () => panggil('GET', '/api/auth/saya'),
  gantiPassword: (data) => panggil('POST', '/api/auth/ganti-password', data),
};

export const apiBarang = {
  daftar: () => panggil('GET', '/api/barang'),
  cariByBarcode: (barcode) =>
    panggil('GET', `/api/barang/barcode/${encodeURIComponent(barcode)}`),
  lookupBarcode: (barcode) =>
    panggil('GET', `/api/barang/barcode/${encodeURIComponent(barcode)}/lookup`),
  tambah: (data) => panggil('POST', '/api/barang', data),
  ubah: (kode, data) =>
    panggil('PUT', `/api/barang/${encodeURIComponent(kode)}`, data),
  hapus: (kode) =>
    panggil('DELETE', `/api/barang/${encodeURIComponent(kode)}`),
};

export const apiTransaksi = {
  daftar: (params = {}) => {
    const query = new URLSearchParams();
    if (params.dari) query.set('dari', params.dari);
    if (params.sampai) query.set('sampai', params.sampai);
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return panggil('GET', `/api/transaksi${suffix}`);
  },
  detail: (nomor) =>
    panggil('GET', `/api/transaksi/${encodeURIComponent(nomor)}`),
  buat: (data) => panggil('POST', '/api/transaksi', data),
};

export const apiBarangMasuk = {
  daftar: (params = {}) => {
    const query = new URLSearchParams();
    if (params.dari) query.set('dari', params.dari);
    if (params.sampai) query.set('sampai', params.sampai);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return panggil('GET', `/api/barang-masuk${suffix}`);
  },
  catat: (data) => panggil('POST', '/api/barang-masuk', data),
};

function bangunQueryLaporan({ periode, tanggal, bulan } = {}) {
  const query = new URLSearchParams();
  if (periode) query.set('periode', periode);
  if (periode === 'mingguan' && tanggal) query.set('tanggal', tanggal);
  if (periode === 'bulanan' && bulan) query.set('bulan', bulan);
  return query.toString();
}

function ekstrakNamaBerkas(disposition, fallback) {
  if (!disposition) return fallback;
  const cocok = /filename="([^"]+)"/i.exec(disposition);
  return cocok && cocok[1] ? cocok[1] : fallback;
}

export const apiLaporan = {
  ambil: (jenis, params = {}) => {
    const qs = bangunQueryLaporan(params);
    return panggil('GET', `/api/laporan/${encodeURIComponent(jenis)}?${qs}`);
  },

  // Mengunduh berkas Excel sebagai blob dan memicu download browser; error 4xx/5xx dilempar sebagai GalatApi
  unduh: async (jenis, params = {}) => {
    const qs = bangunQueryLaporan(params);
    const jalur = `/api/laporan/${encodeURIComponent(jenis)}/ekspor?${qs}`;

    let res;
    try {
      res = await fetch(jalur, {
        method: 'GET',
        credentials: 'same-origin',
      });
    } catch {
      throw new GalatApi(0, PESAN_JARINGAN);
    }

    if (!res.ok) {
      let json = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }

      if (res.status >= 500 && !json) {
        throw new GalatApi(res.status, PESAN_JARINGAN);
      }

      if (res.status === 401 && typeof penanganSesiBerakhir === 'function') {
        penanganSesiBerakhir(jalur);
      }

      throw new GalatApi(
        res.status,
        json?.pesan || 'Gagal mengunduh berkas laporan.'
      );
    }

    const blob = await res.blob();
    const namaFallback = `KasirKu_Laporan_${jenis}.xlsx`;
    const namaBerkas = ekstrakNamaBerkas(
      res.headers.get('content-disposition'),
      namaFallback
    );

    const url = window.URL.createObjectURL(blob);
    try {
      const tautan = document.createElement('a');
      tautan.href = url;
      tautan.download = namaBerkas;
      document.body.appendChild(tautan);
      tautan.click();
      tautan.remove();
    } finally {
      window.URL.revokeObjectURL(url);
    }

    return { namaBerkas };
  },
};

export const apiPengguna = {
  daftar: (q = '') => {
    const suffix = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return panggil('GET', `/api/pengguna${suffix}`);
  },
  tambah: (data) => panggil('POST', '/api/pengguna', data),
  ubah: (id, data) =>
    panggil('PUT', `/api/pengguna/${encodeURIComponent(id)}`, data),
  ubahStatus: (id, aktif) =>
    panggil('PATCH', `/api/pengguna/${encodeURIComponent(id)}/status`, {
      aktif,
    }),
  resetPassword: (id, passwordBaru) =>
    panggil('PATCH', `/api/pengguna/${encodeURIComponent(id)}/password`, {
      passwordBaru,
    }),
};

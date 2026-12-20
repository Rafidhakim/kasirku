import { normalisasiBarcode } from './validasi.js';

const TTL_DITEMUKAN_MS = 24 * 60 * 60 * 1000; // 24 jam
const TTL_TIDAK_DITEMUKAN_MS = 5 * 60 * 1000; // 5 menit
const MAKS_ENTRI_CACHE = 500;
const FIELDS_OFF =
  'product_name,product_name_id,brands,categories,generic_name,quantity,image_front_small_url,image_front_url,image_url,manufacturing_places';

// Sumber terbuka resmi dari ekosistem Open Facts (tanpa API key, wajib User-Agent khusus)
const DAFTAR_SUMBER = [
  {
    nama: 'Open Food Facts',
    buatUrl: (barcode) =>
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
        barcode
      )}.json?fields=${FIELDS_OFF}`,
  },
  {
    nama: 'Open Beauty Facts',
    buatUrl: (barcode) =>
      `https://world.openbeautyfacts.org/api/v2/product/${encodeURIComponent(
        barcode
      )}.json?fields=${FIELDS_OFF}`,
  },
  {
    nama: 'Open Products Facts',
    buatUrl: (barcode) =>
      `https://world.openproductsfacts.org/api/v2/product/${encodeURIComponent(
        barcode
      )}.json?fields=${FIELDS_OFF}`,
  },
];

function teksBersih(nilai) {
  if (typeof nilai !== 'string') return '';
  return nilai.trim();
}

// Validasi URL gambar agar hanya menerima URL http/https yang valid
function validasiUrlGambar(url) {
  const bersih = teksBersih(url);
  if (!bersih) return '';
  try {
    const parsed = new URL(bersih);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

// Normalisasi respons API Open Facts menjadi format internal KasirKu yang konsisten
function normalisasiProdukOpenFacts(barcode, namaSumber, product) {
  const nama =
    teksBersih(product.product_name_id) || teksBersih(product.product_name);
  const merek = teksBersih(product.brands);
  const kategoriMentah = teksBersih(product.categories);
  const kategori = kategoriMentah
    ? kategoriMentah
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join(', ')
    : '';
  const deskripsi = teksBersih(product.generic_name);
  const beratBersih = teksBersih(product.quantity);
  const produsen = teksBersih(product.manufacturing_places);
  const gambar = validasiUrlGambar(
    product.image_front_small_url ||
      product.image_front_url ||
      product.image_url
  );

  return {
    barcode,
    ditemukan: true,
    layananTersedia: true,
    dariCache: false,
    sumber: namaSumber,
    nama,
    merek,
    kategori,
    deskripsi,
    beratBersih,
    produsen,
    gambar,
  };
}

function hasilKosong(barcode, layananTersedia) {
  return {
    barcode,
    ditemukan: false,
    layananTersedia,
    dariCache: false,
    sumber: null,
    nama: '',
    merek: '',
    kategori: '',
    deskripsi: '',
    beratBersih: '',
    produsen: '',
    gambar: '',
  };
}

/**
 * Service pencarian informasi produk eksternal berdasarkan barcode.
 * Menggunakan Open Food Facts -> Open Beauty Facts -> Open Products Facts
 * dilengkapi timeout, validasi URL gambar, dan cache memori dengan masa berlaku (TTL).
 */
export function buatBarcodeLookupService({
  fetchFn = fetch,
  timeoutMs = 5000,
  userAgent = 'KasirKu/1.0 (https://kasirku.local)',
  waktuSekarang = () => Date.now(),
  ttlDitemukanMs = TTL_DITEMUKAN_MS,
  ttlTidakDitemukanMs = TTL_TIDAK_DITEMUKAN_MS,
} = {}) {
  // Cache in-memory sederhana dengan TTL (tanpa membuat tabel database baru)
  const cache = new Map();

  function ambilDariCache(barcode) {
    const entri = cache.get(barcode);
    if (!entri) return null;
    if (waktuSekarang() >= entri.kedaluwarsaPada) {
      cache.delete(barcode);
      return null;
    }
    return { ...entri.data, dariCache: true };
  }

  function simpanKeCache(barcode, data, ttlMs) {
    if (cache.size >= MAKS_ENTRI_CACHE) {
      const kunciTerlama = cache.keys().next().value;
      if (kunciTerlama !== undefined) {
        cache.delete(kunciTerlama);
      }
    }
    cache.set(barcode, {
      data: { ...data, dariCache: false },
      kedaluwarsaPada: waktuSekarang() + ttlMs,
    });
  }

  async function panggilSumber(sumber, barcode) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchFn(sumber.buatUrl(barcode), {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (res.status === 404) {
        return { ok: true, ditemukan: false };
      }

      if (!res.ok) {
        return { ok: false };
      }

      let json;
      try {
        json = await res.json();
      } catch {
        return { ok: false };
      }

      if (!json || typeof json !== 'object') {
        return { ok: false };
      }

      if (json.status === 1 && json.product && typeof json.product === 'object') {
        const ternormalisasi = normalisasiProdukOpenFacts(
          barcode,
          sumber.nama,
          json.product
        );
        // Pastikan minimal ada nama atau merek agar hasil benar-benar bermanfaat
        if (ternormalisasi.nama || ternormalisasi.merek) {
          return { ok: true, ditemukan: true, data: ternormalisasi };
        }
      }

      return { ok: true, ditemukan: false };
    } catch {
      return { ok: false };
    } finally {
      clearTimeout(timer);
    }
  }

  async function cariBarcode(barcodeMentah) {
    const barcode = normalisasiBarcode(barcodeMentah);
    if (!barcode) {
      return hasilKosong('', true);
    }

    const dariCache = ambilDariCache(barcode);
    if (dariCache) {
      return dariCache;
    }

    let adaSumberBerhasilDihubungi = false;

    for (let i = 0; i < DAFTAR_SUMBER.length; i += 1) {
      const hasil = await panggilSumber(DAFTAR_SUMBER[i], barcode);
      if (hasil.ok) {
        adaSumberBerhasilDihubungi = true;
        if (hasil.ditemukan) {
          simpanKeCache(barcode, hasil.data, ttlDitemukanMs);
          return hasil.data;
        }
      }
    }

    // Kegagalan jaringan / layanan tidak pernah disimpan di cache agar langsung pulih saat online
    if (!adaSumberBerhasilDihubungi) {
      return hasilKosong(barcode, false);
    }

    const tidakDitemukan = hasilKosong(barcode, true);
    simpanKeCache(barcode, tidakDitemukan, ttlTidakDitemukanMs);
    return tidakDitemukan;
  }

  return {
    cariBarcode,
    bersihkanCache: () => cache.clear(),
  };
}

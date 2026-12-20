const PREFIX = 'kasirku:';

/**
 * Membaca data JSON dari localStorage dengan aman.
 * Mengembalikan nilai fallback jika kunci belum ada atau gagal dibaca.
 */
export function bacaStorage(kunci, fallback) {
  try {
    const mentah = window.localStorage.getItem(`${PREFIX}${kunci}`);
    if (mentah === null) {
      return fallback;
    }
    return JSON.parse(mentah);
  } catch {
    return fallback;
  }
}

/**
 * Menyimpan data JSON ke localStorage dengan aman.
 */
export function simpanStorage(kunci, nilai) {
  try {
    window.localStorage.setItem(`${PREFIX}${kunci}`, JSON.stringify(nilai));
  } catch {
    // Abaikan jika storage penuh atau diblokir browser
  }
}

/**
 * Menghapus kunci tertentu dari localStorage dengan aman.
 */
export function hapusStorage(kunci) {
  try {
    window.localStorage.removeItem(`${PREFIX}${kunci}`);
  } catch {
    // Abaikan jika gagal menghapus
  }
}

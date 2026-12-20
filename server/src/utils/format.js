const formatterAngka = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

/**
 * Memformat angka menjadi format Rupiah tanpa desimal, contoh: "Rp 14.000".
 */
export function formatRupiah(angka) {
  const nilai = Number(angka) || 0;
  const negatif = nilai < 0;
  const terformat = formatterAngka.format(Math.abs(Math.round(nilai)));
  return negatif ? `-Rp ${terformat}` : `Rp ${terformat}`;
}

import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NAMA_TOKO } from '../../config';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import styles from './Layout.module.css';

function ambilJudulHalaman(pathname) {
  if (pathname === '/login') return 'Masuk';
  if (pathname === '/') return 'Beranda';
  if (pathname === '/kasir') return 'Kasir';
  if (pathname === '/riwayat') return 'Riwayat';
  if (pathname === '/barang') return 'Daftar Barang';
  if (pathname === '/barang-masuk') return 'Barang Masuk';
  if (pathname === '/laporan') return 'Laporan';
  if (pathname === '/pengguna') return 'Manajemen Pengguna';
  if (pathname.startsWith('/struk/')) return 'Struk Transaksi';
  return 'Halaman Tidak Ditemukan';
}

export function Layout() {
  const location = useLocation();
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Tutup drawer mobile secara otomatis saat lebar layar kembali ke desktop
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 899px)');
    const handleChange = (event) => {
      if (!event.matches) {
        setIsMobileOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const handleToggleSidebar = () => {
    const isMobile = window.matchMedia('(max-width: 899px)').matches;
    if (isMobile) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsDesktopCollapsed((prev) => !prev);
    }
  };

  const pageTitle = ambilJudulHalaman(location.pathname);

  // Perbarui judul tab browser sesuai halaman aktif
  useEffect(() => {
    document.title = `${pageTitle} | ${NAMA_TOKO}`;
  }, [pageTitle]);

  return (
    <div className={styles.shell}>
      <Sidebar
        isCollapsed={isDesktopCollapsed}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className={styles.mainColumn}>
        <Topbar pageTitle={pageTitle} onToggleSidebar={handleToggleSidebar} />
        <main className={styles.content}>
          <div className={styles.container}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

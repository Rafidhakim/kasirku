import { NavLink, useNavigate } from 'react-router-dom';
import {
  FileSpreadsheet,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  PackagePlus,
  ShoppingCart,
  Store,
  Users,
  X,
} from 'lucide-react';
import { NAMA_TOKO } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import styles from './Sidebar.module.css';

const MENU_GRUP = [
  {
    label: null,
    items: [{ to: '/', label: 'Beranda', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'TRANSAKSI',
    items: [
      { to: '/kasir', label: 'Kasir', icon: Store },
      { to: '/riwayat', label: 'Riwayat', icon: History },
    ],
  },
  {
    label: 'DATA',
    perluPeran: 'admin',
    items: [
      { to: '/barang', label: 'Daftar Barang', icon: Package },
      { to: '/barang-masuk', label: 'Barang Masuk', icon: PackagePlus },
      { to: '/laporan', label: 'Laporan', icon: FileSpreadsheet },
      { to: '/pengguna', label: 'Manajemen Pengguna', icon: Users },
    ],
  },
];

export function Sidebar({ isCollapsed, isMobileOpen, onCloseMobile }) {
  const navigate = useNavigate();
  const { pengguna, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    onCloseMobile();
    navigate('/login', { replace: true });
  };

  // Sembunyikan grup menu khusus admin jika pengguna bukan admin
  const menuTampil = MENU_GRUP.filter(
    (grup) => !grup.perluPeran || pengguna?.peran === grup.perluPeran
  );

  const sidebarClasses = [
    styles.sidebar,
    isCollapsed ? styles.collapsed : '',
    isMobileOpen ? styles.mobileOpen : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {isMobileOpen && (
        <div
          className={styles.backdrop}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={sidebarClasses} aria-label="Navigasi utama">
        <div className={styles.inner}>
          <div className={styles.brandRow}>
            <div className={styles.brand}>
              <div className={styles.logoBox} aria-hidden="true">
                <ShoppingCart size={20} strokeWidth={2.4} />
              </div>
              <span className={styles.brandName}>{NAMA_TOKO}</span>
            </div>

            <button
              type="button"
              className={styles.closeBtn}
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
            >
              <X size={20} />
            </button>
          </div>

          <nav className={styles.nav}>
            {menuTampil.map((grup, index) => (
              <div key={grup.label || `grup-${index}`} className={styles.group}>
                {grup.label && (
                  <p className={styles.groupLabel}>{grup.label}</p>
                )}
                <ul className={styles.menuList}>
                  {grup.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          end={item.end}
                          onClick={onCloseMobile}
                          className={({ isActive }) =>
                            `${styles.navLink} ${isActive ? styles.active : ''}`
                          }
                        >
                          <Icon size={19} strokeWidth={2.1} aria-hidden="true" />
                          <span>{item.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className={styles.footer}>
            <Button
              variant="danger"
              fullWidth
              onClick={handleLogout}
              aria-label="Keluar dari akun"
              className={styles.resetBtn}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>LOGOUT</span>
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}

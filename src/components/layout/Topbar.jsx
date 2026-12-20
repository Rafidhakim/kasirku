import { Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { NotifikasiStok } from '../NotifikasiStok';
import { MenuPengguna } from './MenuPengguna';
import styles from './Topbar.module.css';

export function Topbar({ pageTitle, onToggleSidebar }) {
  const { theme, setTheme } = useTheme();

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onToggleSidebar}
          aria-label="Lipat atau buka sidebar navigasi"
        >
          <Menu size={21} strokeWidth={2.2} />
        </button>
        <h1 className={styles.pageTitle}>{pageTitle}</h1>
      </div>

      <div className={styles.right}>
        <div
          className={styles.themeToggle}
          role="group"
          aria-label="Pilih tema tampilan"
        >
          <button
            type="button"
            className={`${styles.themeOption} ${
              theme === 'light' ? styles.themeActive : ''
            }`}
            onClick={() => setTheme('light')}
            aria-pressed={theme === 'light'}
            aria-label="Mode terang"
          >
            <Sun size={14} aria-hidden="true" />
            <span>Light</span>
          </button>
          <button
            type="button"
            className={`${styles.themeOption} ${
              theme === 'dark' ? styles.themeActive : ''
            }`}
            onClick={() => setTheme('dark')}
            aria-pressed={theme === 'dark'}
            aria-label="Mode gelap"
          >
            <Moon size={14} aria-hidden="true" />
            <span>Dark</span>
          </button>
        </div>

        <NotifikasiStok />
        <MenuPengguna />
      </div>
    </header>
  );
}

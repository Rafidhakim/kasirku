import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Moon, ShoppingCart, Sun } from 'lucide-react';
import { NAMA_TOKO } from '../config';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import styles from './Login.module.css';

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status, pesanSesi, hapusPesanSesi, login } = useAuth();
  const { theme, setTheme } = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [tampilPassword, setTampilPassword] = useState(false);
  const [pesanError, setPesanError] = useState('');
  const [sedangMasuk, setSedangMasuk] = useState(false);

  useEffect(() => {
    document.title = `Masuk | ${NAMA_TOKO}`;
  }, []);

  if (status === 'memuat') {
    return (
      <div className={styles.page}>
        <p className={styles.loadingText}>Memuat sesi...</p>
      </div>
    );
  }

  if (status === 'masuk') {
    const tujuan = location.state?.dari || '/';
    return <Navigate to={tujuan} replace />;
  }

  const pesanTampil = pesanError || pesanSesi;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pesanSesi) hapusPesanSesi();

    if (!username.trim() || !password) {
      setPesanError('Username dan password wajib diisi.');
      return;
    }

    setSedangMasuk(true);
    setPesanError('');

    const hasil = await login(username.trim(), password);
    setSedangMasuk(false);

    if (!hasil.ok) {
      setPesanError(hasil.pesan);
      return;
    }

    const tujuan = location.state?.dari || '/';
    navigate(tujuan, { replace: true });
  };

  return (
    <div className={styles.page}>
      <div className={styles.themeBar}>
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
      </div>

      <main className={styles.center}>
        <Card className={styles.card}>
          <div className={styles.brand}>
            <div className={styles.logoBox} aria-hidden="true">
              <ShoppingCart size={22} strokeWidth={2.4} />
            </div>
            <span className={styles.brandName}>{NAMA_TOKO}</span>
          </div>

          <div className={styles.heading}>
            <h1 className={styles.title}>Masuk</h1>
            <p className={styles.subtitle}>
              Silakan masuk menggunakan akun kasir atau admin Anda.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label htmlFor="login-username" className={styles.label}>
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (pesanError) setPesanError('');
                  if (pesanSesi) hapusPesanSesi();
                }}
                placeholder="Masukkan username"
                className={styles.input}
                autoFocus
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="login-password" className={styles.label}>
                Password
              </label>
              <div className={styles.passwordWrap}>
                <input
                  id="login-password"
                  type={tampilPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (pesanError) setPesanError('');
                    if (pesanSesi) hapusPesanSesi();
                  }}
                  placeholder="Masukkan password"
                  className={styles.passwordInput}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setTampilPassword((prev) => !prev)}
                  aria-label={
                    tampilPassword ? 'Sembunyikan password' : 'Tampilkan password'
                  }
                >
                  {tampilPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {pesanTampil && <Alert variant="error">{pesanTampil}</Alert>}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={sedangMasuk}
              className={styles.submitBtn}
            >
              {sedangMasuk ? 'Memproses...' : 'Masuk'}
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}

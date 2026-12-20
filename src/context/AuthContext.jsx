import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { apiAuth, aturPenanganSesiBerakhir } from '../api/klien';

const AuthContext = createContext(null);

/**
 * Mengelola status sesi pengguna dari cookie httpOnly lewat endpoint /api/auth/*.
 * Tidak menyimpan token, password, ataupun profil pengguna di localStorage/sessionStorage.
 */
export function AuthProvider({ children }) {
  const [pengguna, setPengguna] = useState(null);
  const [status, setStatus] = useState('memuat'); // 'memuat' | 'masuk' | 'keluar'
  const [pesanSesi, setPesanSesi] = useState('');
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Saat aplikasi pertama kali dibuka, cek sesi aktif di server
  useEffect(() => {
    let aktif = true;

    async function cekSesiAwal() {
      try {
        const data = await apiAuth.saya();
        if (!aktif) return;
        setPengguna(data.pengguna);
        setStatus('masuk');
      } catch {
        if (!aktif) return;
        setPengguna(null);
        setStatus('keluar');
      }
    }

    cekSesiAwal();
    return () => {
      aktif = false;
    };
  }, []);

  // Daftarkan penangan global jika terjadi 401 saat pengguna sebelumnya sedang masuk
  useEffect(() => {
    aturPenanganSesiBerakhir(() => {
      if (statusRef.current === 'masuk') {
        setPengguna(null);
        setStatus('keluar');
        setPesanSesi('Sesi berakhir, silakan masuk lagi.');
      }
    });

    return () => {
      aturPenanganSesiBerakhir(null);
    };
  }, []);

  const login = useCallback(async (username, password) => {
    try {
      const data = await apiAuth.login({ username, password });
      setPengguna(data.pengguna);
      setStatus('masuk');
      setPesanSesi('');
      return { ok: true, pengguna: data.pengguna };
    } catch (err) {
      return {
        ok: false,
        pesan: err.pesan || 'Gagal masuk. Silakan coba lagi.',
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiAuth.logout();
    } catch {
      // Tetap kosongkan state sesi klien meskipun server tidak terjangkau
    } finally {
      setPengguna(null);
      setStatus('keluar');
      setPesanSesi('');
    }
  }, []);

  const gantiPassword = useCallback(async (passwordLama, passwordBaru) => {
    try {
      await apiAuth.gantiPassword({ passwordLama, passwordBaru });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        pesan: err.pesan || 'Gagal mengganti password.',
      };
    }
  }, []);

  const hapusPesanSesi = useCallback(() => {
    setPesanSesi('');
  }, []);

  return (
    <AuthContext.Provider
      value={{
        pengguna,
        status,
        pesanSesi,
        hapusPesanSesi,
        login,
        logout,
        gantiPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return context;
}

import { createContext, useContext, useEffect, useState } from 'react';
import { bacaStorage, simpanStorage } from '../utils/storage';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const tersimpan = bacaStorage('theme', 'light');
    const temaAwal = tersimpan === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', temaAwal);
    return temaAwal;
  });

  // Terapkan atribut data-theme pada elemen <html> dan simpan ke localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    simpanStorage('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return context;
}

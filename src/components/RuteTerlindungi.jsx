import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';

/**
 * Pembungkus rute terproteksi:
 * - Menunggu pengecekan sesi awal saat status "memuat"
 * - Mengarahkan ke /login (sambil mengingat tujuan) saat status "keluar"
 * - Menampilkan "Akses ditolak" jika peran pengguna tidak memenuhi `perluPeran`
 */
export function RuteTerlindungi({ perluPeran = null, children }) {
  const { pengguna, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (status === 'memuat') {
    return (
      <div
        style={{
          padding: '48px 16px',
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontWeight: 600,
        }}
      >
        Memuat sesi...
      </div>
    );
  }

  if (status === 'keluar' || !pengguna) {
    const tujuan = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ dari: tujuan }} replace />;
  }

  if (perluPeran && pengguna.peran !== perluPeran) {
    return (
      <Card>
        <EmptyState
          icon={ShieldOff}
          title="Akses ditolak"
          description="Halaman ini hanya untuk Admin."
          actions={
            <Button variant="primary" onClick={() => navigate('/')}>
              Ke Beranda
            </Button>
          }
        />
      </Card>
    );
  }

  return children;
}

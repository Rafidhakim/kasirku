import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { RuteTerlindungi } from './components/RuteTerlindungi';
import { Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { Login } from './pages/Login';
import { Beranda } from './pages/Beranda';
import { Kasir } from './pages/Kasir';
import { Riwayat } from './pages/Riwayat';
import { DaftarBarang } from './pages/DaftarBarang';
import { BarangMasuk } from './pages/BarangMasuk';
import { Laporan } from './pages/Laporan';
import { ManajemenPengguna } from './pages/ManajemenPengguna';
import { Struk } from './pages/Struk';

function HalamanTidakDitemukan() {
  return (
    <Card
      title="404 — Halaman Tidak Ditemukan"
      subtitle="Alamat yang Anda tuju tidak tersedia di KasirKu."
    >
      <Link to="/">
        <Button variant="primary">Kembali ke Beranda</Button>
      </Link>
    </Card>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <RuteTerlindungi>
              <Layout />
            </RuteTerlindungi>
          }
        >
          <Route path="/" element={<Beranda />} />
          <Route path="/kasir" element={<Kasir />} />
          <Route path="/riwayat" element={<Riwayat />} />
          <Route
            path="/barang"
            element={
              <RuteTerlindungi perluPeran="admin">
                <DaftarBarang />
              </RuteTerlindungi>
            }
          />
          <Route
            path="/barang-masuk"
            element={
              <RuteTerlindungi perluPeran="admin">
                <BarangMasuk />
              </RuteTerlindungi>
            }
          />
          <Route
            path="/laporan"
            element={
              <RuteTerlindungi perluPeran="admin">
                <Laporan />
              </RuteTerlindungi>
            }
          />
          <Route
            path="/pengguna"
            element={
              <RuteTerlindungi perluPeran="admin">
                <ManajemenPengguna />
              </RuteTerlindungi>
            }
          />
          <Route path="/struk/:nomor" element={<Struk />} />
          <Route path="*" element={<HalamanTidakDitemukan />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

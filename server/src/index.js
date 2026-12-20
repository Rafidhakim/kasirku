import { config } from './config.js';
import { bukaDatabase } from './db/koneksi.js';
import { inisialisasiSkema } from './db/skema.js';
import { buatApp } from './app.js';

const db = bukaDatabase(config.DB_PATH);
inisialisasiSkema(db);

const app = buatApp({ db, konfigurasi: config });

app.listen(config.PORT, () => {
  console.log(
    `Server KasirKu berjalan di http://localhost:${config.PORT} (${config.NODE_ENV})`
  );
});

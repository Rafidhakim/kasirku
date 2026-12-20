import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

/**
 * Membuka koneksi database SQLite dan mengaktifkan foreign keys serta mode WAL.
 */
export function bukaDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    const folder = path.dirname(dbPath);
    fs.mkdirSync(folder, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  return db;
}

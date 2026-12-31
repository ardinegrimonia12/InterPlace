import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';

const sqlite = new SQLiteConnection(CapacitorSQLite);
let db;
const key = 'interplace_docs';

export const native = () => Capacitor.getPlatform() === 'android';

export async function initDB() {
  if (!native()) return;
  const { result } = await sqlite.checkConnectionsConsistency();
  const exists = (await sqlite.isConnection('interplace', false)).result;
  db =
    result && exists
      ? await sqlite.retrieveConnection('interplace', false)
      : await sqlite.createConnection(
          'interplace',
          false,
          'no-encryption',
          1,
          false
        );
  await db.open();
  await db.execute(
    'CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, note TEXT, photo TEXT, lat REAL, lng REAL, created TEXT)'
  );
}

export async function loadDocs() {
  if (!native()) return JSON.parse(localStorage.getItem(key) || '[]');
  return (await db.query('SELECT * FROM docs ORDER BY created DESC')).values || [];
}

export async function saveDoc(d) {
  if (!native()) {
    const all = await loadDocs();
    localStorage.setItem(key, JSON.stringify([d, ...all]));
    return;
  }
  await db.run(
    'INSERT INTO docs (id,note,photo,lat,lng,created) VALUES (?,?,?,?,?,?)',
    [d.id, d.note, d.photo, d.lat, d.lng, d.created]
  );
}

import * as SQLite from 'expo-sqlite';
import { MIGRATIONS } from './schema';

export type { Table } from './schema';
export { notify, onDataChange, useQuery } from './live';

export const DB_NAME = 'app.db';

let _db: SQLite.SQLiteDatabase | null = null;

/**
 * The single app database. Opened lazily and migrated on first use.
 * Repos use the *sync* API: tables are small, statements are sub-millisecond, and sync reads mean screens
 * render with data on the first frame.
 */
export function db(): SQLite.SQLiteDatabase {
  if (_db) return _db;
  const d = SQLite.openDatabaseSync(DB_NAME);
  d.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  migrate(d);
  _db = d;
  return d;
}

function migrate(d: SQLite.SQLiteDatabase) {
  const row = d.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const step = MIGRATIONS[version];
    const next = version + 1;
    d.withTransactionSync(() => {
      if (typeof step === 'string') d.execSync(step);
      else step(d);
      d.execSync(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}

/** Short unique id (time-sortable prefix). */
export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- tiny key/value prefs ----------

export function kvGet(key: string): string | null {
  return db().getFirstSync<{ value: string | null }>('SELECT value FROM kv WHERE key = ?', key)?.value ?? null;
}

export function kvSet(key: string, value: string | null) {
  db().runSync('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

// ---------- json helpers for *_json columns ----------

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const toJson = (v: unknown) => JSON.stringify(v ?? null);

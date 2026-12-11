import type { SQLiteDatabase } from 'expo-sqlite';

/** Every table a screen can subscribe to with useQuery(). Add yours here. */
export type Table = 'kv';

/** Local SQLite migrations, applied in order (PRAGMA user_version). Never edit a shipped one: append a new step. */
export const MIGRATIONS: (string | ((d: SQLiteDatabase) => void))[] = [`CREATE TABLE kv (key TEXT PRIMARY KEY NOT NULL, value TEXT);`];

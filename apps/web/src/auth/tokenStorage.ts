import { openDB, type DBSchema } from 'idb';

interface TokenDB extends DBSchema {
  tokens: {
    key: string;
    value: string;
  };
}

const DB_NAME = 'ckm-auth';
const DB_VERSION = 1;
const STORE_NAME = 'tokens';
const REFRESH_KEY = 'refresh_token';

async function getDB() {
  return openDB<TokenDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore(STORE_NAME);
    },
  });
}

export async function getRefreshToken(): Promise<string | null> {
  const db = await getDB();
  const token = await db.get(STORE_NAME, REFRESH_KEY);
  return token ?? null;
}

export async function setRefreshToken(token: string): Promise<void> {
  const db = await getDB();
  await db.put(STORE_NAME, token, REFRESH_KEY);
}

export async function clearRefreshToken(): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, REFRESH_KEY);
}

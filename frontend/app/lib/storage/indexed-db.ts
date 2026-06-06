import { openDB, type DBSchema } from "idb";

type StoredDocument = {
  key: string;
  value: unknown;
};

interface DeusExMachinaDB extends DBSchema {
  documents: {
    key: string;
    value: StoredDocument;
  };
}

const DB_NAME = "deus-ex-machina";
const DB_VERSION = 1;
const DOCUMENT_STORE = "documents";

function canUseIndexedDB() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

async function getDatabase() {
  if (!canUseIndexedDB()) {
    return null;
  }

  return openDB<DeusExMachinaDB>(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(DOCUMENT_STORE)) {
        database.createObjectStore(DOCUMENT_STORE, {
          keyPath: "key",
        });
      }
    },
  });
}

export async function getStoredDocument<T>(key: string) {
  const database = await getDatabase();

  if (!database) {
    return null;
  }

  const record = await database.get(DOCUMENT_STORE, key);
  return (record?.value as T | undefined) ?? null;
}

export async function setStoredDocument<T>(key: string, value: T) {
  const database = await getDatabase();

  if (!database) {
    return;
  }

  await database.put(DOCUMENT_STORE, {
    key,
    value,
  });
}

export async function deleteStoredDocument(key: string) {
  const database = await getDatabase();

  if (!database) {
    return;
  }

  await database.delete(DOCUMENT_STORE, key);
}

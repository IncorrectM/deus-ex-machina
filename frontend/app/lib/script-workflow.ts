import {
  deleteStoredDocument,
  getStoredDocument,
  setStoredDocument,
} from "~/lib/storage/indexed-db";
import { ScriptDocumentSchema, type ScriptDocument } from "~/types/script";

const SCRIPT_STORAGE_KEY = "deus-ex-machina:script-document";

export async function saveScriptDocument(scriptDocument: ScriptDocument) {
  await setStoredDocument(SCRIPT_STORAGE_KEY, scriptDocument);
  removeLegacySessionDocument(SCRIPT_STORAGE_KEY);
}

export async function loadScriptDocument() {
  const storedScript = await getStoredDocument<unknown>(SCRIPT_STORAGE_KEY);
  const scriptSource =
    storedScript ?? loadLegacySessionDocument(SCRIPT_STORAGE_KEY);

  try {
    const result = ScriptDocumentSchema.safeParse(scriptSource);

    if (!result.success) {
      await clearScriptDocument();
      return null;
    }

    if (!storedScript) {
      await saveScriptDocument(result.data);
      removeLegacySessionDocument(SCRIPT_STORAGE_KEY);
    }

    return result.data;
  } catch {
    return null;
  }
}

export async function clearScriptDocument() {
  await deleteStoredDocument(SCRIPT_STORAGE_KEY);
  removeLegacySessionDocument(SCRIPT_STORAGE_KEY);
}

function loadLegacySessionDocument(key: string) {
  if (typeof window === "undefined") {
    return null;
  }

  const storedValue = window.sessionStorage.getItem(key);

  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue) as unknown;
  } catch {
    return null;
  }
}

function removeLegacySessionDocument(key: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(key);
}

import {
  deleteStoredDocument,
  getStoredDocument,
  setStoredDocument,
} from "~/lib/storage/indexed-db";
import {
  ChapterScriptGenerationBundleSchema,
  ScriptDocumentSchema,
  ScriptMergeIndexSchema,
  type ChapterScriptGenerationBundle,
  type ScriptDocument,
  type ScriptMergeIndex,
} from "~/types/script";

const SCRIPT_STORAGE_KEY = "deus-ex-machina:script-document";
const CHAPTER_SCRIPT_BUNDLES_STORAGE_KEY =
  "deus-ex-machina:chapter-script-bundles";
const SCRIPT_MERGE_INDEX_STORAGE_KEY = "deus-ex-machina:script-merge-index";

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
  await deleteStoredDocument(CHAPTER_SCRIPT_BUNDLES_STORAGE_KEY);
  await deleteStoredDocument(SCRIPT_MERGE_INDEX_STORAGE_KEY);
  removeLegacySessionDocument(SCRIPT_STORAGE_KEY);
}

export async function saveChapterScriptBundles(
  bundles: ChapterScriptGenerationBundle[],
) {
  await setStoredDocument(CHAPTER_SCRIPT_BUNDLES_STORAGE_KEY, bundles);
}

export async function loadChapterScriptBundles() {
  const storedBundles = await getStoredDocument<unknown>(
    CHAPTER_SCRIPT_BUNDLES_STORAGE_KEY,
  );
  const result = zodArraySafeParse(
    ChapterScriptGenerationBundleSchema,
    storedBundles,
  );

  return result ?? [];
}

export async function saveScriptMergeIndex(mergeIndex: ScriptMergeIndex) {
  await setStoredDocument(SCRIPT_MERGE_INDEX_STORAGE_KEY, mergeIndex);
}

export async function loadScriptMergeIndex() {
  const storedMergeIndex = await getStoredDocument<unknown>(
    SCRIPT_MERGE_INDEX_STORAGE_KEY,
  );
  const result = ScriptMergeIndexSchema.safeParse(storedMergeIndex);

  return result.success ? result.data : null;
}

function zodArraySafeParse<T>(
  schema: {
    safeParse: (
      value: unknown,
    ) => { success: true; data: T } | { success: false };
  },
  value: unknown,
) {
  if (!Array.isArray(value)) {
    return null;
  }

  const parsedItems: T[] = [];

  for (const item of value) {
    const result = schema.safeParse(item);

    if (!result.success) {
      return null;
    }

    parsedItems.push(result.data);
  }

  return parsedItems;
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

import type { ScriptDocument } from "~/types/script";

const SCRIPT_STORAGE_KEY = "deus-ex-machina:script-document";

export function saveScriptDocument(scriptDocument: ScriptDocument) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(
    SCRIPT_STORAGE_KEY,
    JSON.stringify(scriptDocument),
  );
}

export function loadScriptDocument() {
  if (typeof window === "undefined") {
    return null;
  }

  const storedScript = window.sessionStorage.getItem(SCRIPT_STORAGE_KEY);

  if (!storedScript) {
    return null;
  }

  try {
    return JSON.parse(storedScript) as ScriptDocument;
  } catch {
    return null;
  }
}

export function clearScriptDocument() {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(SCRIPT_STORAGE_KEY);
}

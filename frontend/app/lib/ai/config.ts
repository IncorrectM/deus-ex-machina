export type GeneralSettings = {
  aiRetryCount: number;
};

const FALLBACK_AI_RETRY_COUNT = 3;
const GENERAL_SETTINGS_STORAGE_KEY = "deus-ex-machina:general-settings";

export const DEFAULT_GENERAL_SETTINGS = {
  aiRetryCount: readPositiveIntegerEnv(
    import.meta.env.VITE_DEMB_AI_RETRY_COUNT,
    FALLBACK_AI_RETRY_COUNT,
  ),
} satisfies GeneralSettings;

export function getAIRetryCount() {
  return loadGeneralSettings().aiRetryCount;
}

export function loadGeneralSettings(): GeneralSettings {
  if (typeof window === "undefined") {
    return DEFAULT_GENERAL_SETTINGS;
  }

  const storedValue = window.localStorage.getItem(GENERAL_SETTINGS_STORAGE_KEY);

  if (!storedValue) {
    return DEFAULT_GENERAL_SETTINGS;
  }

  try {
    return normalizeGeneralSettings(JSON.parse(storedValue));
  } catch {
    return DEFAULT_GENERAL_SETTINGS;
  }
}

export function saveGeneralSettings(settings: GeneralSettings) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    GENERAL_SETTINGS_STORAGE_KEY,
    JSON.stringify(normalizeGeneralSettings(settings)),
  );
}

function normalizeGeneralSettings(value: unknown): GeneralSettings {
  if (!isRecord(value)) {
    return DEFAULT_GENERAL_SETTINGS;
  }

  return {
    aiRetryCount: readPositiveIntegerValue(
      value.aiRetryCount,
      DEFAULT_GENERAL_SETTINGS.aiRetryCount,
    ),
  };
}

function readPositiveIntegerEnv(value: unknown, fallback: number) {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }

  return readPositiveIntegerValue(Number(value), fallback);
}

function readPositiveIntegerValue(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    return fallback;
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

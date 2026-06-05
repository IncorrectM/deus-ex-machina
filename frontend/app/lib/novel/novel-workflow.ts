import type { NovelChapter } from "~/lib/novel/chapter-splitter";

const STORAGE_KEY = "deus-ex-machina:novel-chapters";

export function saveNovelChapters(chapters: NovelChapter[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chapters));
}

export function loadNovelChapters() {
  if (typeof window === "undefined") {
    return [];
  }

  const storedChapters = window.sessionStorage.getItem(STORAGE_KEY);

  if (!storedChapters) {
    return [];
  }

  try {
    return JSON.parse(storedChapters) as NovelChapter[];
  } catch {
    return [];
  }
}

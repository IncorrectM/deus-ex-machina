import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import type { ChapterSceneSummaryList } from "~/types/script";

const CHAPTERS_STORAGE_KEY = "deus-ex-machina:novel-chapters";
const SCENE_SUMMARIES_STORAGE_KEY = "deus-ex-machina:chapter-scene-summaries";

export function saveNovelChapters(chapters: NovelChapter[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(CHAPTERS_STORAGE_KEY, JSON.stringify(chapters));
}

export function loadNovelChapters() {
  if (typeof window === "undefined") {
    return [];
  }

  const storedChapters = window.sessionStorage.getItem(CHAPTERS_STORAGE_KEY);

  if (!storedChapters) {
    return [];
  }

  try {
    return JSON.parse(storedChapters) as NovelChapter[];
  } catch {
    return [];
  }
}

export function saveChapterSceneSummaries(
  summaries: ChapterSceneSummaryList[],
) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(
    SCENE_SUMMARIES_STORAGE_KEY,
    JSON.stringify(summaries),
  );
}

export function loadChapterSceneSummaries() {
  if (typeof window === "undefined") {
    return [];
  }

  const storedSummaries = window.sessionStorage.getItem(
    SCENE_SUMMARIES_STORAGE_KEY,
  );

  if (!storedSummaries) {
    return [];
  }

  try {
    return JSON.parse(storedSummaries) as ChapterSceneSummaryList[];
  } catch {
    return [];
  }
}

export function createSceneSummaryRouteId(
  chapterIndex: number,
  sceneIndex: number,
) {
  return `chapter-${chapterIndex}-scene-${sceneIndex + 1}`;
}

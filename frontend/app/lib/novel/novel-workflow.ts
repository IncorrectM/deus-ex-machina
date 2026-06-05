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

export function mergeNovelChapters(
  chapters: NovelChapter[],
  selectedChapterIndexes: number[],
  title: string,
) {
  const selectedIndexes = new Set(selectedChapterIndexes);
  const firstSelectedIndex = chapters.findIndex((chapter) =>
    selectedIndexes.has(chapter.index),
  );

  if (firstSelectedIndex < 0) {
    return chapters;
  }

  const selectedChapters = chapters.filter((chapter) =>
    selectedIndexes.has(chapter.index),
  );
  const mergedChapter: NovelChapter = {
    index: 0,
    title,
    content: selectedChapters
      .map((chapter) => `${chapter.title}\n\n${chapter.content}`)
      .join("\n\n"),
  };

  const mergedChapters = [
    ...chapters
      .slice(0, firstSelectedIndex)
      .filter((chapter) => !selectedIndexes.has(chapter.index)),
    mergedChapter,
    ...chapters
      .slice(firstSelectedIndex)
      .filter((chapter) => !selectedIndexes.has(chapter.index)),
  ];

  return mergedChapters.map((chapter, index) => ({
    ...chapter,
    index: index + 1,
  }));
}

export type NovelChapterPart = {
  title: string;
  content: string;
};

export function splitNovelChapter(
  chapters: NovelChapter[],
  chapterIndex: number,
  parts: NovelChapterPart[],
) {
  const targetIndex = chapters.findIndex(
    (chapter) => chapter.index === chapterIndex,
  );

  if (targetIndex < 0) {
    return chapters;
  }

  const nextChapters = [
    ...chapters.slice(0, targetIndex),
    ...parts.map((part) => ({
      index: 0,
      title: part.title,
      content: part.content,
    })),
    ...chapters.slice(targetIndex + 1),
  ];

  return nextChapters.map((chapter, index) => ({
    ...chapter,
    index: index + 1,
  }));
}

export function renameNovelChapter(
  chapters: NovelChapter[],
  chapterIndex: number,
  title: string,
) {
  return chapters.map((chapter) =>
    chapter.index === chapterIndex ? { ...chapter, title } : chapter,
  );
}

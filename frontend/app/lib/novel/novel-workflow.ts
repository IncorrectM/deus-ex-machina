import {
  formatNovelChapterTitle,
  type NovelChapter,
} from "~/lib/novel/chapter-splitter";
import {
  getStoredDocument,
  setStoredDocument,
} from "~/lib/storage/indexed-db";
import type { ChapterSceneSummaryList } from "~/types/script";

const CHAPTERS_STORAGE_KEY = "deus-ex-machina:novel-chapters";
const SCENE_SUMMARIES_STORAGE_KEY = "deus-ex-machina:chapter-scene-summaries";
const SOURCE_TITLE_STORAGE_KEY = "deus-ex-machina:novel-source-title";

export async function saveNovelChapters(chapters: NovelChapter[]) {
  await setStoredDocument(CHAPTERS_STORAGE_KEY, chapters);
  removeLegacySessionDocument(CHAPTERS_STORAGE_KEY);
}

export async function loadNovelChapters() {
  const storedChapters =
    await getStoredDocument<NovelChapter[]>(CHAPTERS_STORAGE_KEY);

  if (storedChapters) {
    return storedChapters;
  }

  const legacyChapters =
    loadLegacySessionDocument<NovelChapter[]>(CHAPTERS_STORAGE_KEY) ?? [];

  if (legacyChapters.length > 0) {
    await saveNovelChapters(legacyChapters);
    removeLegacySessionDocument(CHAPTERS_STORAGE_KEY);
  }

  return legacyChapters;
}

export async function saveChapterSceneSummaries(
  summaries: ChapterSceneSummaryList[],
) {
  await setStoredDocument(SCENE_SUMMARIES_STORAGE_KEY, summaries);
  removeLegacySessionDocument(SCENE_SUMMARIES_STORAGE_KEY);
}

export async function saveNovelSourceTitle(sourceTitle: string | null) {
  await setStoredDocument(SOURCE_TITLE_STORAGE_KEY, sourceTitle);
  removeLegacySessionDocument(SOURCE_TITLE_STORAGE_KEY);
}

export async function loadNovelSourceTitle() {
  const storedSourceTitle = await getStoredDocument<string | null>(
    SOURCE_TITLE_STORAGE_KEY,
  );

  if (storedSourceTitle !== undefined) {
    return storedSourceTitle;
  }

  const legacySourceTitle =
    loadLegacySessionDocument<string | null>(SOURCE_TITLE_STORAGE_KEY) ?? null;

  if (legacySourceTitle) {
    await saveNovelSourceTitle(legacySourceTitle);
    removeLegacySessionDocument(SOURCE_TITLE_STORAGE_KEY);
  }

  return legacySourceTitle;
}

export function deriveNovelSourceTitleFromFilename(filename: string) {
  const baseName = filename.replace(/\.[^.]+$/, "").trim();

  return baseName || null;
}

export async function loadChapterSceneSummaries() {
  const storedSummaries = await getStoredDocument<ChapterSceneSummaryList[]>(
    SCENE_SUMMARIES_STORAGE_KEY,
  );

  if (storedSummaries) {
    return storedSummaries;
  }

  const legacySummaries =
    loadLegacySessionDocument<ChapterSceneSummaryList[]>(
      SCENE_SUMMARIES_STORAGE_KEY,
    ) ?? [];

  if (legacySummaries.length > 0) {
    await saveChapterSceneSummaries(legacySummaries);
    removeLegacySessionDocument(SCENE_SUMMARIES_STORAGE_KEY);
  }

  return legacySummaries;
}

function loadLegacySessionDocument<T>(key: string) {
  if (typeof window === "undefined") {
    return null;
  }

  const storedValue = window.sessionStorage.getItem(key);

  if (!storedValue) {
    return null;
  }

  try {
    return JSON.parse(storedValue) as T;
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
  const firstSelectedChapter = selectedChapters[0];
  const lastSelectedChapter = selectedChapters[selectedChapters.length - 1];
  const mergedChapter: NovelChapter = {
    index: 0,
    title,
    content: selectedChapters
      .map(
        (chapter) => `${formatNovelChapterTitle(chapter)}\n\n${chapter.content}`,
      )
      .join("\n\n"),
    sourceStartOffset: firstSelectedChapter?.sourceStartOffset ?? 0,
    sourceEndOffset: lastSelectedChapter?.sourceEndOffset ?? 0,
    contentStartOffset: firstSelectedChapter?.contentStartOffset ?? 0,
    contentEndOffset: lastSelectedChapter?.contentEndOffset ?? 0,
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
  const targetChapter = chapters[targetIndex];

  if (targetIndex < 0) {
    return chapters;
  }

  let nextContentStartOffset = targetChapter.contentStartOffset;
  const nextChapters = [
    ...chapters.slice(0, targetIndex),
    ...parts.map((part) => {
      const contentStartOffset = nextContentStartOffset;
      const contentEndOffset = contentStartOffset + part.content.length;
      nextContentStartOffset = contentEndOffset;

      return {
        index: 0,
        title: part.title,
        content: part.content,
        sourceStartOffset: contentStartOffset,
        sourceEndOffset: contentEndOffset,
        contentStartOffset,
        contentEndOffset,
      };
    }),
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

export function updateNovelChapterContent(
  chapters: NovelChapter[],
  chapterIndex: number,
  content: string,
) {
  return chapters.map((chapter) =>
    chapter.index === chapterIndex ? { ...chapter, content } : chapter,
  );
}

export function deleteNovelChapter(
  chapters: NovelChapter[],
  chapterIndex: number,
) {
  return chapters
    .filter((chapter) => chapter.index !== chapterIndex)
    .map((chapter, index) => ({
      ...chapter,
      index: index + 1,
    }));
}

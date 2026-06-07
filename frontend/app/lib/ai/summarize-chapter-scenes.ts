import { callLLM } from "~/lib/ai/call-llm";
import { getAIRetryCount } from "~/lib/ai/config";
import {
  buildSceneSummaryPrompt,
  parseSceneSummaryResponse,
} from "~/lib/ai/prompts/build-scene-summary-prompt";
import {
  formatNovelChapterTitle,
  type NovelChapter,
} from "~/lib/novel/chapter-splitter";
import type { ChapterSceneSummaryList } from "~/types/script";

export async function getSceneSummaryWithRetry(
  chapterIndex: number,
  chapterTitle: string,
  chapterContent: string,
  retryCount = getAIRetryCount(),
): Promise<ChapterSceneSummaryList> {
  const prompt = buildSceneSummaryPrompt(
    chapterIndex,
    chapterTitle,
    chapterContent,
  );

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      const response = await callLLM({ prompt });
      return parseSceneSummaryResponse(response.content);
    } catch (error) {
      console.error(`Attempt ${attempt} failed: ${error}`);

      if (attempt === retryCount) {
        throw new Error(
          `Failed to get valid scene summary after ${retryCount} attempts.`,
        );
      }
    }
  }

  throw new Error("Unexpected error in getSceneSummaryWithRetry");
}

export async function summarizeChapterScenes(
  chapters: NovelChapter[],
  {
    concurrency = 3,
    onChapterComplete,
    onChapterError,
    onChapterStart,
    onProgress,
    retryCount = getAIRetryCount(),
  }: {
    concurrency?: number;
    onChapterComplete?: (
      chapter: NovelChapter,
      summary: ChapterSceneSummaryList,
      completed: number,
      total: number,
    ) => void;
    onChapterError?: (chapter: NovelChapter, error: unknown) => void;
    onChapterStart?: (chapter: NovelChapter) => void;
    onProgress?: (completed: number, total: number, chapter: NovelChapter) => void;
    retryCount?: number;
  } = {},
) {
  const summaries = new Array<ChapterSceneSummaryList>(chapters.length);
  const workerCount = Math.max(1, Math.min(concurrency, chapters.length));
  let nextIndex = 0;
  let completed = 0;

  async function worker() {
    while (nextIndex < chapters.length) {
      const chapterIndex = nextIndex;
      nextIndex += 1;

      const chapter = chapters[chapterIndex];
      onChapterStart?.(chapter);

      try {
        const summary = await getSceneSummaryWithRetry(
          chapter.index,
          formatNovelChapterTitle(chapter),
          chapter.content,
          retryCount,
        );
        summaries[chapterIndex] = summary;
        completed += 1;
        onChapterComplete?.(chapter, summary, completed, chapters.length);
        onProgress?.(completed, chapters.length, chapter);
      } catch (error) {
        onChapterError?.(chapter, error);
        throw error;
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return summaries;
}

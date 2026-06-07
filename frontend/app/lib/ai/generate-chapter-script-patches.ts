import { callLLM } from "~/lib/ai/call-llm";
import { getAIRetryCount } from "~/lib/ai/config";
import {
  buildChapterMemoryBundlePrompt,
  parseChapterMemoryBundleResponse,
} from "~/lib/ai/prompts/build-chapter-memory-bundle-prompt";
import {
  buildChapterScriptPatchPrompt,
  parseChapterScriptPatchResponse,
} from "~/lib/ai/prompts/build-chapter-script-patch-prompt";
import {
  formatNovelChapterTitle,
  type NovelChapter,
} from "~/lib/novel/chapter-splitter";
import { waitForLoadingOverlayPaint } from "~/lib/ui/loading-timing";
import { mergeChapterScriptPatchesToDocument } from "~/lib/script-patch-workflow";
import type {
  ChapterMemoryBundle,
  ChapterSceneSummaryList,
  ChapterScriptGenerationBundle,
  ChapterScriptPatch,
  ScriptDocument,
  ScriptMergeIndex,
} from "~/types/script";

export async function generateChapterScriptPatches({
  chapterSceneSummaries,
  chapters,
  existingBundles = [],
  onChapterComplete,
  onChapterStart,
  onChapterStatus,
  previousSummaryWindow = 3,
  retryCount = getAIRetryCount(),
}: {
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapters: NovelChapter[];
  existingBundles?: ChapterScriptGenerationBundle[];
  onChapterComplete?: (
    chapter: NovelChapter,
    bundle: ChapterScriptGenerationBundle,
  ) => void;
  onChapterStart?: (chapter: NovelChapter) => void;
  onChapterStatus?: (
    chapter: NovelChapter,
    status: ChapterGenerationStatus,
  ) => void;
  previousSummaryWindow?: number;
  retryCount?: number;
}) {
  const bundles: ChapterScriptGenerationBundle[] = [];
  const selectedChapterIndexes = new Set(
    chapters.map((chapter) => chapter.index),
  );
  const existingContextBundles = existingBundles
    .filter(
      (bundle) =>
        !selectedChapterIndexes.has(bundle.chapterScriptPatch.chapterIndex),
    )
    .sort(
      (first, second) =>
        first.chapterScriptPatch.chapterIndex -
        second.chapterScriptPatch.chapterIndex,
    );
  const generatedMemoryBundles: ChapterMemoryBundle[] = [];
  const scriptJobs: Array<{
    chapter: NovelChapter;
    memoryBundle: ChapterMemoryBundle;
    promise: Promise<
      | { chapterScriptPatch: ChapterScriptPatch }
      | { error: unknown }
    >;
  }> = [];

  for (const chapter of chapters) {
    onChapterStart?.(chapter);
    onChapterStatus?.(chapter, "waiting");

    const previousSummaries = chapterSceneSummaries
      .filter((summary) => summary.chapter_index < chapter.index)
      .slice(-previousSummaryWindow);
    const sceneSummary = chapterSceneSummaries.find(
      (summary) => summary.chapter_index === chapter.index,
    );

    const memoryBundle = await generateChapterMemoryBundleWithRetry(
      {
        chapter,
        previousMemoryBundles: buildPreviousMemoryBundles({
          chapterIndex: chapter.index,
          existingContextBundles,
          generatedMemoryBundles,
        }),
        previousSummaries,
        sceneSummary,
        onChapterStatus,
      },
      retryCount,
    );

    generatedMemoryBundles.push(memoryBundle);

    onChapterStatus?.(chapter, "updating-memory");
    await waitForLoadingOverlayPaint();

    const scriptPromise = generateChapterScriptPatchWithRetry(
      {
        chapter,
        memoryContext: buildMemoryContext(
          buildPreviousMemoryBundles({
            chapterIndex: chapter.index + 1,
            existingContextBundles,
            generatedMemoryBundles,
          }),
        ),
        previousSummaries,
        sceneSummary,
        onChapterStatus,
      },
      retryCount,
    ).then((chapterScriptPatch) => ({ chapterScriptPatch }));

    scriptJobs.push({
      chapter,
      memoryBundle,
      promise: scriptPromise.catch((error) => ({ error })),
    });
  }

  for (let index = 0; index < scriptJobs.length; index++) {
    const { chapter, memoryBundle, promise } = scriptJobs[index];
    const result = await promise;

    if ("error" in result) {
      throw result.error instanceof Error
        ? result.error
        : new Error(
            `Failed to generate chapter script patch for chapter ${chapter.index}.`,
          );
    }

    const bundle = {
      ...memoryBundle,
      chapterScriptPatch: result.chapterScriptPatch,
    } satisfies ChapterScriptGenerationBundle;

    bundles.push(bundle);
    onChapterComplete?.(chapter, bundle);
  }

  return bundles;
}

export async function generateLongNovelScriptStructure({
  chapterSceneSummaries,
  chapters,
  existingBundles,
  onChapterComplete,
  onChapterStart,
  onChapterStatus,
}: {
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapters: NovelChapter[];
  existingBundles?: ChapterScriptGenerationBundle[];
  onChapterComplete?: (
    chapter: NovelChapter,
    bundle: ChapterScriptGenerationBundle,
  ) => void;
  onChapterStart?: (chapter: NovelChapter) => void;
  onChapterStatus?: (
    chapter: NovelChapter,
    status: ChapterGenerationStatus,
  ) => void;
}): Promise<{
  bundles: ChapterScriptGenerationBundle[];
  mergeIndex: ScriptMergeIndex;
  scriptDocument: ScriptDocument;
}> {
  const bundles = await generateChapterScriptPatches({
    chapterSceneSummaries,
    chapters,
    existingBundles,
    onChapterComplete,
    onChapterStart,
    onChapterStatus,
  });
  const { mergeIndex, scriptDocument } = mergeChapterScriptPatchesToDocument({
    bundles,
    chapters,
  });

  return { bundles, mergeIndex, scriptDocument };
}

async function generateChapterScriptPatchWithRetry(
  {
    chapter,
    memoryContext,
    previousSummaries,
    sceneSummary,
    onChapterStatus,
  }: {
    chapter: NovelChapter;
    memoryContext: unknown;
    previousSummaries: ChapterSceneSummaryList[];
    sceneSummary?: ChapterSceneSummaryList;
    onChapterStatus?: (
      chapter: NovelChapter,
      status: ChapterGenerationStatus,
    ) => void;
  },
  retryCount: number,
) {
  const chapterTitle = formatNovelChapterTitle(chapter);
  const prompt = buildChapterScriptPatchPrompt({
    chapter,
    chapterTitle,
    memoryContext,
    previousSummaries,
    sceneSummary,
  });

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      onChapterStatus?.(chapter, "writing-script");
      const response = await callLLM({ prompt, temperature: 0.2 });
      return parseChapterScriptPatchResponse(response.content);
    } catch (error) {
      console.error(`Attempt ${attempt} failed: ${error}`);

      if (attempt === retryCount) {
        throw new Error(
          error instanceof Error
            ? error.message
            : `Failed to generate chapter script patch after ${retryCount} attempts.`,
        );
      }
    }
  }

  throw new Error("Unexpected error in generateChapterScriptPatchWithRetry");
}

async function generateChapterMemoryBundleWithRetry(
  {
    chapter,
    previousMemoryBundles,
    previousSummaries,
    sceneSummary,
    onChapterStatus,
  }: {
    chapter: NovelChapter;
    previousMemoryBundles: ChapterMemoryBundle[];
    previousSummaries: ChapterSceneSummaryList[];
    sceneSummary?: ChapterSceneSummaryList;
    onChapterStatus?: (
      chapter: NovelChapter,
      status: ChapterGenerationStatus,
    ) => void;
  },
  retryCount: number,
) {
  const chapterTitle = formatNovelChapterTitle(chapter);
  const prompt = buildChapterMemoryBundlePrompt({
    chapter,
    chapterTitle,
    memoryContext: buildMemoryContext(previousMemoryBundles),
    previousSummaries,
    sceneSummary,
  });

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      onChapterStatus?.(chapter, "summarizing");
      const response = await callLLM({ prompt, temperature: 0.2 });
      return parseChapterMemoryBundleResponse(response.content);
    } catch (error) {
      console.error(`Attempt ${attempt} failed: ${error}`);

      if (attempt === retryCount) {
        throw new Error(
          error instanceof Error
            ? error.message
            : `Failed to generate chapter memory bundle after ${retryCount} attempts.`,
        );
      }
    }
  }

  throw new Error("Unexpected error in generateChapterMemoryBundleWithRetry");
}

function buildMemoryContext(previousBundles: ChapterMemoryBundle[]) {
  return previousBundles.slice(-5).map((bundle) => ({
    chapterIndex: bundle.chapterSummary.chapterIndex,
    chapterTitle: bundle.chapterSummary.chapterTitle,
    summary: bundle.chapterSummary.summary,
    facts: bundle.chapterSummary.facts,
    inferences: bundle.chapterSummary.inferences,
    uncertainties: bundle.chapterSummary.uncertainties,
    keyEvents: bundle.chapterSummary.keyEvents,
    endingState: bundle.chapterSummary.endingState,
    globalMemoryPatch: bundle.globalMemoryPatch,
    arcMemoryPatches: bundle.arcMemoryPatches,
  }));
}

function buildPreviousMemoryBundles({
  chapterIndex,
  existingContextBundles,
  generatedMemoryBundles,
}: {
  chapterIndex: number;
  existingContextBundles: ChapterScriptGenerationBundle[];
  generatedMemoryBundles: ChapterMemoryBundle[];
}) {
  return [...existingContextBundles, ...generatedMemoryBundles]
    .filter((bundle) => bundle.chapterSummary.chapterIndex < chapterIndex)
    .sort(
      (first, second) =>
        first.chapterSummary.chapterIndex - second.chapterSummary.chapterIndex,
    );
}

export type ChapterGenerationStatus =
  | "waiting"
  | "summarizing"
  | "updating-memory"
  | "writing-script"
  | "done"
  | "error";

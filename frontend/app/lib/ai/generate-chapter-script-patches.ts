import { callLLM } from "~/lib/ai/call-llm";
import {
  buildChapterScriptPatchPrompt,
  parseChapterScriptPatchResponse,
} from "~/lib/ai/prompts/build-chapter-script-patch-prompt";
import {
  formatNovelChapterTitle,
  type NovelChapter,
} from "~/lib/novel/chapter-splitter";
import { mergeChapterScriptPatchesToDocument } from "~/lib/script-patch-workflow";
import type {
  ChapterSceneSummaryList,
  ChapterScriptGenerationBundle,
  ScriptDocument,
  ScriptMergeIndex,
} from "~/types/script";

export async function generateChapterScriptPatches({
  chapterSceneSummaries,
  chapters,
  onChapterComplete,
  onChapterStart,
  previousSummaryWindow = 3,
  retryCount = 2,
}: {
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapters: NovelChapter[];
  onChapterComplete?: (
    chapter: NovelChapter,
    bundle: ChapterScriptGenerationBundle,
  ) => void;
  onChapterStart?: (chapter: NovelChapter) => void;
  previousSummaryWindow?: number;
  retryCount?: number;
}) {
  const bundles: ChapterScriptGenerationBundle[] = [];

  for (const chapter of chapters) {
    onChapterStart?.(chapter);

    const bundle = await generateChapterScriptPatchWithRetry(
      {
        chapter,
        chapterSceneSummaries,
        previousBundles: bundles,
        previousSummaries: chapterSceneSummaries
          .filter((summary) => summary.chapter_index < chapter.index)
          .slice(-previousSummaryWindow),
      },
      retryCount,
    );

    bundles.push(bundle);
    onChapterComplete?.(chapter, bundle);
  }

  return bundles;
}

export async function generateLongNovelScriptStructure({
  chapterSceneSummaries,
  chapters,
  onChapterComplete,
  onChapterStart,
}: {
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapters: NovelChapter[];
  onChapterComplete?: (
    chapter: NovelChapter,
    bundle: ChapterScriptGenerationBundle,
  ) => void;
  onChapterStart?: (chapter: NovelChapter) => void;
}): Promise<{
  bundles: ChapterScriptGenerationBundle[];
  mergeIndex: ScriptMergeIndex;
  scriptDocument: ScriptDocument;
}> {
  const bundles = await generateChapterScriptPatches({
    chapterSceneSummaries,
    chapters,
    onChapterComplete,
    onChapterStart,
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
    chapterSceneSummaries,
    previousBundles,
    previousSummaries,
  }: {
    chapter: NovelChapter;
    chapterSceneSummaries: ChapterSceneSummaryList[];
    previousBundles: ChapterScriptGenerationBundle[];
    previousSummaries: ChapterSceneSummaryList[];
  },
  retryCount: number,
) {
  const sceneSummary = chapterSceneSummaries.find(
    (summary) => summary.chapter_index === chapter.index,
  );
  const chapterTitle = formatNovelChapterTitle(chapter);
  const prompt = buildChapterScriptPatchPrompt({
    chapter,
    chapterTitle,
    memoryContext: buildMemoryContext(previousBundles),
    previousSummaries,
    sceneSummary,
  });

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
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

function buildMemoryContext(previousBundles: ChapterScriptGenerationBundle[]) {
  return previousBundles.slice(-5).map((bundle) => ({
    chapterIndex: bundle.chapterSummary.chapterIndex,
    chapterTitle: bundle.chapterSummary.chapterTitle,
    summary: bundle.chapterSummary.summary,
    keyEvents: bundle.chapterSummary.keyEvents,
    endingState: bundle.chapterSummary.endingState,
    globalMemoryPatch: bundle.globalMemoryPatch,
    arcMemoryPatches: bundle.arcMemoryPatches,
    continuityNotes: bundle.chapterScriptPatch.continuityNotes,
    unresolvedQuestions: bundle.chapterScriptPatch.unresolvedQuestions,
  }));
}

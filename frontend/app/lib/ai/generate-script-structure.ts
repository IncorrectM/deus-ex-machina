import { callLLM } from "~/lib/ai/call-llm";
import { getAIRetryCount } from "~/lib/ai/config";
import {
  buildScriptStructurePrompt,
  parseScriptStructureResponse,
} from "~/lib/ai/prompts/build-script-structure-prompt";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import type { ChapterSceneSummaryList, ScriptDocument } from "~/types/script";

export async function generateScriptStructureWithRetry(
  {
    chapterSceneSummaries,
    chapters,
  }: {
    chapterSceneSummaries: ChapterSceneSummaryList[];
    chapters: NovelChapter[];
  },
  retryCount = getAIRetryCount(),
): Promise<ScriptDocument> {
  const prompt = buildScriptStructurePrompt({
    chapterSceneSummaries,
    chapters,
  });

  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      const response = await callLLM({ prompt, temperature: 0.2 });
      return parseScriptStructureResponse(response.content);
    } catch (error) {
      console.error(`Attempt ${attempt} failed: ${error}`);

      if (attempt === retryCount) {
        throw new Error(
          error instanceof Error
            ? error.message
            : `Failed to generate script structure after ${retryCount} attempts.`,
        );
      }
    }
  }

  throw new Error("Unexpected error in generateScriptStructureWithRetry");
}

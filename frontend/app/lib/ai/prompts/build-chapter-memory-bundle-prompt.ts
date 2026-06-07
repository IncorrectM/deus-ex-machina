import { z } from "zod";

import { purifyJsonFromAIResponse } from "~/lib/utils";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import {
  ChapterMemoryBundleSchema,
  type ChapterSceneSummaryList,
} from "~/types/script";

export function buildChapterMemoryBundlePrompt({
  chapter,
  chapterTitle,
  memoryContext,
  previousSummaries,
  sceneSummary,
}: {
  chapter: NovelChapter;
  chapterTitle: string;
  memoryContext: unknown;
  previousSummaries: ChapterSceneSummaryList[];
  sceneSummary?: ChapterSceneSummaryList;
}) {
  const jsonSchema = z.toJSONSchema(ChapterMemoryBundleSchema, {
    target: "draft-2020-12",
  });

  return `
你是一名专业影视编剧助理。请先为当前小说章节生成章节摘要和记忆更新 Patch。

要求：
1. 严格输出符合 JSON Schema 的 JSON。
2. 不要输出 Markdown。
3. 不要输出解释文字。
4. 只处理当前章节，不要生成其他章节的内容。
5. chapterSummary 需要完整覆盖当前章节的关键事实、推断和不确定信息。
6. facts 只写明确事实，inferences 只写合理推断，uncertainties 写无法确定的信息。
7. chapterSummary.genres 必须输出当前章节能体现的类型标签，例如：剧情、悬疑、动作、爱情、奇幻、科幻、历史、犯罪、喜剧、惊悚。不要超过 3 个。

JSON Schema:
${JSON.stringify(jsonSchema, null, 2)}

当前章节：
${JSON.stringify(
  {
    chapterIndex: chapter.index,
    chapterTitle,
    sourceRange: {
      sourceStartOffset: chapter.sourceStartOffset,
      sourceEndOffset: chapter.sourceEndOffset,
      contentStartOffset: chapter.contentStartOffset,
      contentEndOffset: chapter.contentEndOffset,
    },
    content: chapter.content,
  },
  null,
  2,
)}

当前章节场景速览：
${JSON.stringify(sceneSummary ?? null, null, 2)}

前序章节场景速览：
${JSON.stringify(previousSummaries, null, 2)}

已生成的故事记忆 Patch 上下文：
${JSON.stringify(memoryContext, null, 2)}
`.trim();
}

export function parseChapterMemoryBundleResponse(response: string) {
  const purified = purifyJsonFromAIResponse(response);

  let data: unknown;
  try {
    data = JSON.parse(purified);
  } catch (error) {
    console.error(`Invalid JSON in chapter memory bundle response: ${error}`);
    throw error;
  }

  const result = ChapterMemoryBundleSchema.safeParse(data);

  if (!result.success) {
    throw new Error(
      `Invalid chapter memory bundle format: ${result.error.message}`,
    );
  }

  return result.data;
}

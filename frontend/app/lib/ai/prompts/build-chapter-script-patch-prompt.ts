import { z } from "zod";

import { purifyJsonFromAIResponse } from "~/lib/utils";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import {
  ChapterScriptGenerationBundleSchema,
  type ChapterSceneSummaryList,
} from "~/types/script";

export function buildChapterScriptPatchPrompt({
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
  const jsonSchema = z.toJSONSchema(ChapterScriptGenerationBundleSchema, {
    target: "draft-2020-12",
  });

  return `
你是一名专业影视编剧助理。请把当前小说章节转换为局部结构化剧本 Patch，并同时输出章节摘要和记忆更新 Patch。

要求：
1. 严格输出符合 JSON Schema 的 JSON。
2. 不要输出 Markdown。
3. 不要输出解释文字。
4. 只处理当前章节，不要生成其他章节的剧本。
5. chapterScriptPatch 内的 localId 只需要在当前章节内唯一，例如 C1、C2、L1、S1。
6. charactersPresent、dialogue.character、timeline.dialogue.character 可以使用角色名或当前章节 localId，但必须能和 localCharacters 对应。
7. 不要编造原文没有依据的重大剧情。
8. facts 只写明确事实，inferences 只写合理推断，uncertainties 写无法确定的信息。
9. timeline 必须按场景中真实发生顺序混排 action 和 dialogue。
10. chapterScriptPatch.scenes[].summary 必须概括该场景本身，不要复用整章概要。
11. localCharacters[].role 只能使用以下角色类型：
    - protagonist: 当前故事或当前章节的主要推动者、主角。
    - antagonist: 与主角目标形成主要阻力或对立的人物。
    - supporting: 有明确功能和持续影响的重要配角。
    - minor: 短暂出现、功能有限的小角色。
    - unknown: 原文依据不足，无法判断。
12. scenes[].interiorExterior 只能使用以下场景类型：
    - INT: 室内场景，例如房间、车厢、洞穴、店铺内部。
    - EXT: 室外场景，例如街道、山林、庭院、战场、天空下的开放空间。
    - INT/EXT: 同一场景同时跨越室内和室外，或内外空间连续交替。
    - UNKNOWN: 原文没有足够依据判断。
13. chapterSummary.genres 必须输出当前章节能体现的类型标签，例如：剧情、悬疑、动作、爱情、奇幻、科幻、历史、犯罪、喜剧、惊悚。不要超过 3 个。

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

export function parseChapterScriptPatchResponse(response: string) {
  const purified = purifyJsonFromAIResponse(response);

  let data: unknown;
  try {
    data = JSON.parse(purified);
  } catch (error) {
    console.error(`Invalid JSON in chapter script patch response: ${error}`);
    throw error;
  }

  const result = ChapterScriptGenerationBundleSchema.safeParse(data);

  if (!result.success) {
    throw new Error(
      `Invalid chapter script patch format: ${result.error.message}`,
    );
  }

  return result.data;
}

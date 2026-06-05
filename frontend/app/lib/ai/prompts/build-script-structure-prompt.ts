import { purifyJsonFromAIResponse } from "~/lib/utils";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import {
  createScriptJsonSchema,
  ScriptDocumentSchema,
  type ChapterSceneSummaryList,
} from "~/types/script";

export function buildScriptStructurePrompt({
  chapterSceneSummaries,
  chapters,
}: {
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapters: NovelChapter[];
}) {
  const jsonSchema = createScriptJsonSchema();

  return `
你是一名专业影视编剧助理，擅长把小说章节改编成初始版本剧本结构。

你的任务是：
根据用户提供的章节正文和章节场景速览，生成一个初始版本剧本结构 JSON。

生成规则：
1. 必须严格输出符合 JSON Schema 的 JSON。
2. 不要输出 Markdown。
3. 不要输出解释文字。
4. 不要新增原文和场景速览中没有依据的重大剧情。
5. 角色 id 使用 C001、C002 递增。
6. 场景 id 使用 S001、S002 递增。
7. scene.characters_present 必须使用角色 id。
8. scene.dialogue 可以为空数组；无法确定对白时不要编造对白。
9. scene.action 应描述可见或可听见的动作。
10. scene.timeline 必须按场景内真实发生顺序混排 action 和 dialogue。
11. timeline 中 type 为 action 时使用 text 字段。
12. timeline 中 type 为 dialogue 时使用 character、line 等对白字段。
13. scene.action 和 scene.dialogue 仍需分别汇总动作和对白，timeline 用来保存两者的出现顺序。
14. metadata.source_chapters 使用输入章节编号。
15. metadata.language 默认使用 zh-CN。
16. metadata.version 使用 0.1。

JSON Schema:
${JSON.stringify(jsonSchema, null, 2)}

章节正文:
${JSON.stringify(chapters, null, 2)}

章节场景速览:
${JSON.stringify(chapterSceneSummaries, null, 2)}
`.trim();
}

export function parseScriptStructureResponse(response: string) {
  const purified = purifyJsonFromAIResponse(response);

  let data: unknown;
  try {
    data = JSON.parse(purified);
  } catch (error) {
    console.error(`Invalid JSON in script structure response: ${error}`);
    throw error;
  }

  const result = ScriptDocumentSchema.safeParse(data);
  if (!result.success) {
    throw new Error(`Invalid script structure format: ${result.error.message}`);
  }

  return result.data;
}

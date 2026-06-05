import { z } from "zod";
import { purifyJsonFromAIResponse } from "~/lib/utils";
import { 
    ChapterSceneSummaryListSchema, 
} from "~/types/script";

export function buildSceneSummaryPrompt(chapterIndex: number, chapterTitle: string, chapterContent: string) {
    const jsonSchema = z.toJSONSchema(ChapterSceneSummaryListSchema);
    
    return `
你是一名专业影视编剧助理，擅长将小说章节拆分为适合剧本改编的场景摘要。

你的任务是：
根据用户提供的小说章节内容，将该章节拆分为若干个场景，并输出结构化 JSON。

拆分规则：
1. 地点明显变化时，应拆分为新场景。
2. 时间明显变化时，应拆分为新场景。
3. 主要出场人物组合明显变化时，可以拆分为新场景。
4. 叙事目标发生变化时，可以拆分为新场景。
5. 回忆、梦境、插叙、幻想等可以拆为独立场景。
6. 不要过度拆分，一个场景应包含一个相对完整的行动单元。
7. 不要新增原文中不存在的剧情、人物、地点或对白。
8. 如果地点或时间不明确，可以省略对应字段。

请严格输出符合下面 JSON Schema 的 JSON。
不要输出 Markdown。
不要输出解释文字。

JSON Schema:
${JSON.stringify(jsonSchema, null, 2)}

章节信息：

chapter_index:
${chapterIndex}

chapter_title:
${chapterTitle}

chapter_content:
${chapterContent}
`.trim();
}

export function parseSceneSummaryResponse(response: string) {
    const purified = purifyJsonFromAIResponse(response);

    let data: unknown;
    try {
        data = JSON.parse(purified);
    } catch (error) {
        console.error(`Invalid JSON in scene summary response: ${error}`);
        throw error;
    }


    const result = ChapterSceneSummaryListSchema.safeParse(data);
    if (!result.success) {
        throw new Error(`Invalid scene summary format: ${result.error.message}`);
    }
    return result.data;
}

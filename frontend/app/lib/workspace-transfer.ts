import { z } from "zod";

import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import {
  loadChapterSceneSummaries,
  loadNovelChapters,
  loadNovelSourceTitle,
  saveChapterSceneSummaries,
  saveNovelChapters,
  saveNovelSourceTitle,
} from "~/lib/novel/novel-workflow";
import {
  clearScriptDocument,
  loadChapterScriptBundles,
  loadScriptDocument,
  loadScriptMergeIndex,
  saveChapterScriptBundles,
  saveScriptDocument,
  saveScriptMergeIndex,
} from "~/lib/script-workflow";
import {
  ChapterSceneSummaryListSchema,
  ChapterScriptGenerationBundleSchema,
  ScriptDocumentSchema,
  ScriptMergeIndexSchema,
} from "~/types/script";

const WORKSPACE_EXPORT_VERSION = 1;

const NovelChapterSchema = z
  .object({
    index: z.number().int().min(1),
    title: z.string(),
    content: z.string(),
    sourceStartOffset: z.number().int().min(0),
    sourceEndOffset: z.number().int().min(0),
    contentStartOffset: z.number().int().min(0),
    contentEndOffset: z.number().int().min(0),
  })
  .strict();

const WorkspaceSnapshotSchema = z
  .object({
    app: z.literal("deus-ex-machina"),
    exportedAt: z.string(),
    version: z.literal(WORKSPACE_EXPORT_VERSION),
    workspace: z
      .object({
        chapterSceneSummaries: z.array(ChapterSceneSummaryListSchema),
        chapterScriptBundles: z.array(ChapterScriptGenerationBundleSchema),
        chapters: z.array(NovelChapterSchema),
        sourceTitle: z.string().nullable(),
        scriptDocument: ScriptDocumentSchema.nullable(),
        scriptMergeIndex: ScriptMergeIndexSchema.nullable(),
      })
      .strict(),
  })
  .strict();

export type WorkspaceSnapshot = z.infer<typeof WorkspaceSnapshotSchema>;

export async function createWorkspaceSnapshot(): Promise<WorkspaceSnapshot> {
  const [
    chapters,
    chapterSceneSummaries,
    scriptDocument,
    chapterScriptBundles,
    scriptMergeIndex,
    sourceTitle,
  ] = await Promise.all([
    loadNovelChapters(),
    loadChapterSceneSummaries(),
    loadScriptDocument(),
    loadChapterScriptBundles(),
    loadScriptMergeIndex(),
    loadNovelSourceTitle(),
  ]);

  return {
    app: "deus-ex-machina",
    exportedAt: new Date().toISOString(),
    version: WORKSPACE_EXPORT_VERSION,
    workspace: {
      chapterSceneSummaries,
      chapterScriptBundles,
      chapters,
      sourceTitle: sourceTitle ?? scriptDocument?.script.metadata.source_title ?? null,
      scriptDocument,
      scriptMergeIndex,
    },
  };
}

export async function importWorkspaceSnapshot(value: unknown) {
  const result = WorkspaceSnapshotSchema.safeParse(value);

  if (!result.success) {
    throw new Error("导入失败：JSON 不是有效的工作区备份。");
  }

  const { workspace } = result.data;
  await saveNovelChapters(workspace.chapters as NovelChapter[]);
  await saveChapterSceneSummaries(workspace.chapterSceneSummaries);
  await saveNovelSourceTitle(
    workspace.sourceTitle ?? workspace.scriptDocument?.script.metadata.source_title ?? null,
  );
  await clearScriptDocument();

  if (workspace.scriptDocument) {
    await saveScriptDocument(workspace.scriptDocument);
    await saveChapterScriptBundles(workspace.chapterScriptBundles);
    if (workspace.scriptMergeIndex) {
      await saveScriptMergeIndex(workspace.scriptMergeIndex);
    }
  }

  return result.data;
}

import type { Route } from "./+types/workspace";
import type * as React from "react";
import {
  ChevronRight,
  Download,
  Merge,
  RefreshCcw,
  Settings,
  WandSparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";

import { generateLongNovelScriptStructure } from "~/lib/ai/generate-chapter-script-patches";
import { getSceneSummaryWithRetry } from "~/lib/ai/summarize-chapter-scenes";
import {
  formatNovelChapterTitle,
  type NovelChapter,
} from "~/lib/novel/chapter-splitter";
import {
  clearScriptDocument,
  loadChapterScriptBundles,
  loadScriptDocument,
  saveChapterScriptBundles,
  saveScriptDocument,
  saveScriptMergeIndex,
} from "~/lib/script-workflow";
import { mergeChapterScriptPatchesToDocument } from "~/lib/script-patch-workflow";
import {
  formatChapterRanges,
  formatCharacterRole,
} from "~/lib/script-display";
import {
  loadChapterSceneSummaries,
  loadNovelChapters,
  deleteNovelChapter,
  mergeNovelChapters,
  loadNovelSourceTitle,
  renameNovelChapter,
  saveChapterSceneSummaries,
  saveNovelChapters,
  splitNovelChapter,
  updateNovelChapterContent,
} from "~/lib/novel/novel-workflow";
import type {
  ChapterSceneSummaryList,
  ChapterScriptGenerationBundle,
  ScriptDocument,
  ScriptMetadata,
  ScriptCharacter,
} from "~/types/script";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  LoadingOverlay,
  type LoadingOverlayItem,
} from "~/components/loading-overlay";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { ScriptEditorDialog } from "~/components/script-editor-dialog";

export function meta({}: Route.MetaArgs) {
  return [{ title: "工作台 | Deus Ex Machina" }];
}

export type WorkspaceOutletContext = {
  chapters: NovelChapter[];
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapterSceneSummaryStatuses: Record<number, ChapterSceneSummaryStatus>;
  scriptDocument: ScriptDocument | null;
  splitChapter: (
    chapterIndex: number,
    parts: { title: string; content: string }[],
  ) => void;
  renameChapter: (chapterIndex: number, title: string) => void;
  updateChapterContent: (chapterIndex: number, content: string) => void;
  deleteChapter: (chapterIndex: number) => void;
  generateChapterSceneSummary: (chapterIndex: number) => Promise<void>;
  updateScriptMetadata: (
    metadataPatch: Partial<Omit<ScriptMetadata, "source_chapters">>,
  ) => void;
  updateScriptScenes: (scenes: ScriptDocument["script"]["scenes"]) => void;
  updateScriptCharacter: (
    characterId: string,
    characterPatch: Partial<ScriptCharacter>,
  ) => void;
  mergeScriptCharacters: (
    sourceCharacterId: string,
    targetCharacterId: string,
  ) => void;
};

export type ChapterSceneSummaryStatus =
  | "idle"
  | "loading"
  | "done"
  | "error";

type ScriptGenerationFilter = "all" | "generated" | "ungenerated";

export default function Workspace() {
  const [scriptDocument, setScriptDocument] =
    useState<ScriptDocument | null>(null);
  const [chapters, setChapters] = useState<NovelChapter[]>([]);
  const [chapterSceneSummaries, setChapterSceneSummaries] = useState<
    ChapterSceneSummaryList[]
  >([]);
  const [chapterSceneSummaryStatuses, setChapterSceneSummaryStatuses] =
    useState<Record<number, ChapterSceneSummaryStatus>>({});
  const [novelSourceTitle, setNovelSourceTitle] = useState<string | null>(null);
  const [hasStoredNovelChapters, setHasStoredNovelChapters] = useState(false);
  const [isSelectingChapters, setIsSelectingChapters] = useState(false);
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergeTitle, setMergeTitle] = useState("");
  const [scriptGenerationError, setScriptGenerationError] = useState<
    string | null
  >(null);
  const [scriptGenerationDialogOpen, setScriptGenerationDialogOpen] =
    useState(false);
  const [scriptGenerationFilter, setScriptGenerationFilter] =
    useState<ScriptGenerationFilter>("all");
  const [scriptGenerationItems, setScriptGenerationItems] = useState<
    LoadingOverlayItem[]
  >([]);
  const [scriptGenerationLoading, setScriptGenerationLoading] = useState(false);
  const [scriptGenerationChapterIndexes, setScriptGenerationChapterIndexes] =
    useState<number[]>([]);
  const [chapterScriptBundles, setChapterScriptBundles] = useState<
    ChapterScriptGenerationBundle[]
  >([]);
  const [selectedChapterIndexes, setSelectedChapterIndexes] = useState<
    number[]
  >([]);
  const workspaceVersionRef = useRef(0);
  const location = useLocation();
  const isWorkspaceIndex = location.pathname === "/workspace";

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspaceData() {
      const [
        storedScript,
        storedChapters,
        storedSummaries,
        storedBundles,
        storedSourceTitle,
      ] =
        await Promise.all([
          loadScriptDocument(),
          loadNovelChapters(),
          loadChapterSceneSummaries(),
          loadChapterScriptBundles(),
          loadNovelSourceTitle(),
        ]);

      if (cancelled) {
        return;
      }

      const hasStoredChapters = storedChapters.length > 0;
      const nextChapters = hasStoredChapters ? storedChapters : [];

      if (storedScript) {
        setScriptDocument(storedScript);
      }
      setNovelSourceTitle(
        storedSourceTitle ??
          storedScript?.script.metadata.source_title ??
          null,
      );

      setHasStoredNovelChapters(hasStoredChapters);
      setChapters(nextChapters);
      setChapterSceneSummaries(storedSummaries);
      setChapterScriptBundles(storedBundles);

      const summarizedChapterIndexes = new Set(
        storedSummaries.map((summary) => summary.chapter_index),
      );
      setChapterSceneSummaryStatuses(
        Object.fromEntries(
          nextChapters.map((chapter) => [
            chapter.index,
            hasStoredChapters && summarizedChapterIndexes.has(chapter.index)
              ? "done"
              : "idle",
          ]),
        ),
      );
    }

    void loadWorkspaceData();

    return () => {
      cancelled = true;
    };
  }, []);

  const generatedChapterIndexes = new Set(
    chapterScriptBundles.map(
      (bundle) => bundle.chapterScriptPatch.chapterIndex,
    ),
  );
  const filteredGenerationChapters = chapters.filter((chapter) => {
    if (scriptGenerationFilter === "generated") {
      return generatedChapterIndexes.has(chapter.index);
    }

    if (scriptGenerationFilter === "ungenerated") {
      return !generatedChapterIndexes.has(chapter.index);
    }

    return true;
  });

  function openScriptGenerationDialog() {
    setScriptGenerationChapterIndexes(chapters.map((chapter) => chapter.index));
    setScriptGenerationFilter("all");
    setScriptGenerationDialogOpen(true);
  }

  function handleMergeChapters() {
    if (selectedChapterIndexes.length < 2 || !mergeTitle.trim()) {
      return;
    }

    const nextChapters = mergeNovelChapters(
      chapters,
      selectedChapterIndexes,
      mergeTitle.trim(),
    );

    resetChapters(nextChapters);
    setSelectedChapterIndexes([]);
    setMergeTitle("");
    setMergeDialogOpen(false);
    setIsSelectingChapters(false);
  }

  function handleSplitChapter(
    chapterIndex: number,
    parts: { title: string; content: string }[],
  ) {
    resetChapters(splitNovelChapter(chapters, chapterIndex, parts));
  }

  function handleRenameChapter(chapterIndex: number, title: string) {
    resetChapters(renameNovelChapter(chapters, chapterIndex, title));
  }

  function handleUpdateChapterContent(chapterIndex: number, content: string) {
    resetChapters(updateNovelChapterContent(chapters, chapterIndex, content));
  }

  function handleDeleteChapter(chapterIndex: number) {
    resetChapters(deleteNovelChapter(chapters, chapterIndex));
  }

  function handleUpdateScriptMetadata(
    metadataPatch: Partial<Omit<ScriptMetadata, "source_chapters">>,
  ) {
    setScriptDocument((currentDocument) => {
      if (!currentDocument) {
        return currentDocument;
      }

      const nextDocument = {
        ...currentDocument,
        script: {
          ...currentDocument.script,
          metadata: {
            ...currentDocument.script.metadata,
            ...metadataPatch,
          },
        },
      };

      void saveScriptDocument(nextDocument);
      return nextDocument;
    });
  }

  function handleUpdateScriptScenes(
    scenes: ScriptDocument["script"]["scenes"],
  ) {
    setScriptDocument((currentDocument) => {
      if (!currentDocument) {
        return currentDocument;
      }

      const nextDocument = {
        ...currentDocument,
        script: {
          ...currentDocument.script,
          scenes: mergeScriptScenes(currentDocument.script.scenes, scenes),
        },
      };

      void saveScriptDocument(nextDocument);
      return nextDocument;
    });
  }

  function handleUpdateScriptCharacter(
    characterId: string,
    characterPatch: Partial<ScriptCharacter>,
  ) {
    setScriptDocument((currentDocument) => {
      if (!currentDocument) {
        return currentDocument;
      }

      const nextDocument = {
        ...currentDocument,
        script: {
          ...currentDocument.script,
          characters: currentDocument.script.characters.map((character) =>
            character.id === characterId
              ? { ...character, ...characterPatch }
              : character,
          ),
        },
      };

      void saveScriptDocument(nextDocument);
      return nextDocument;
    });
  }

  function handleMergeScriptCharacters(
    sourceCharacterId: string,
    targetCharacterId: string,
  ) {
    setScriptDocument((currentDocument) => {
      if (!currentDocument || sourceCharacterId === targetCharacterId) {
        return currentDocument;
      }

      const sourceCharacter = currentDocument.script.characters.find(
        (character) => character.id === sourceCharacterId,
      );
      const targetCharacter = currentDocument.script.characters.find(
        (character) => character.id === targetCharacterId,
      );

      if (!sourceCharacter || !targetCharacter) {
        return currentDocument;
      }

      const nextCharacters = currentDocument.script.characters
        .filter((character) => character.id !== sourceCharacterId)
        .map((character) =>
          character.id === targetCharacterId
            ? {
                ...character,
                aliases: mergeCharacterAliases(targetCharacter, sourceCharacter),
              }
            : character,
        );
      const nextScenes = currentDocument.script.scenes.map((scene) => ({
        ...scene,
        characters_present: uniqueStrings(
          scene.characters_present.map((characterId) =>
            characterId === sourceCharacterId ? targetCharacterId : characterId,
          ),
        ),
        dialogue: scene.dialogue?.map((line) =>
          isSourceCharacterReference(line, sourceCharacter)
            ? {
                ...line,
                character: targetCharacter.name,
                character_id: targetCharacterId,
              }
            : line,
        ),
        timeline: scene.timeline.map((item) =>
          item.type === "dialogue" &&
          isSourceCharacterReference(item, sourceCharacter)
            ? {
                ...item,
                character: targetCharacter.name,
                character_id: targetCharacterId,
              }
            : item,
        ),
      }));
      const nextDocument = {
        ...currentDocument,
        script: {
          ...currentDocument.script,
          characters: nextCharacters,
          scenes: nextScenes,
        },
      };

      void saveScriptDocument(nextDocument);
      return nextDocument;
    });
  }

  function resetChapters(nextChapters: NovelChapter[]) {
    workspaceVersionRef.current += 1;
    setChapters(nextChapters);
    setScriptDocument(null);
    void clearScriptDocument();
    setChapterScriptBundles([]);
    setHasStoredNovelChapters(true);
    void saveNovelChapters(nextChapters);
    setChapterSceneSummaries([]);
    void saveChapterSceneSummaries([]);
    setChapterSceneSummaryStatuses(
      Object.fromEntries(
        nextChapters.map((chapter) => [chapter.index, "idle"]),
      ),
    );
  }

  async function handleGenerateChapterSceneSummary(chapterIndex: number) {
    const chapter = chapters.find((item) => item.index === chapterIndex);

    if (!chapter) {
      return;
    }

    const workspaceVersion = workspaceVersionRef.current;
    setChapterSummaryStatus(
      setChapterSceneSummaryStatuses,
      chapter.index,
      "loading",
    );

    try {
      const summary = await getSceneSummaryWithRetry(
        chapter.index,
        formatNovelChapterTitle(chapter),
        chapter.content,
      );

      if (workspaceVersionRef.current !== workspaceVersion) {
        return;
      }

      setChapterSceneSummaries((currentSummaries) => {
        const nextSummaries = mergeChapterSceneSummary(
          currentSummaries,
          summary,
        );
        void saveChapterSceneSummaries(nextSummaries);
        return nextSummaries;
      });
      setChapterSummaryStatus(
        setChapterSceneSummaryStatuses,
        chapter.index,
        "done",
      );
    } catch (error) {
      console.error(`Scene summary generation failed: ${error}`);

      if (workspaceVersionRef.current !== workspaceVersion) {
        return;
      }

      setChapterSummaryStatus(
        setChapterSceneSummaryStatuses,
        chapter.index,
        "error",
      );
    }
  }

  async function handleGenerateScriptStructure(chapterIndexes: number[]) {
    const selectedIndexes = new Set(chapterIndexes);
    const selectedChapters = chapters.filter((chapter) =>
      selectedIndexes.has(chapter.index),
    );

    if (selectedChapters.length === 0) {
      return;
    }

    setScriptGenerationDialogOpen(false);
    setScriptGenerationError(null);
    setScriptGenerationLoading(true);
    setScriptGenerationItems(
      selectedChapters.map((chapter) => ({
        id: chapter.index,
        label: formatNovelChapterTitle(chapter),
        status: "waiting",
      })),
    );

    try {
      const { bundles } = await generateLongNovelScriptStructure({
        chapterSceneSummaries,
        chapters: selectedChapters,
        existingBundles: chapterScriptBundles,
        onChapterComplete: (chapter) => {
          setScriptGenerationItems((items) =>
            updateLoadingItemStatus(items, chapter.index, "done"),
          );
        },
        onChapterStart: (chapter) => {
          setScriptGenerationItems((items) =>
            updateLoadingItemStatus(items, chapter.index, "waiting"),
          );
        },
        onChapterStatus: (chapter, status) => {
          setScriptGenerationItems((items) =>
            updateLoadingItemStatus(items, chapter.index, status),
          );
        },
      });

      const nextBundles = mergeChapterScriptBundles(
        chapterScriptBundles,
        bundles,
      );
      const generatedChapterIndexes = new Set(
        nextBundles.map((bundle) => bundle.chapterScriptPatch.chapterIndex),
      );
      const generatedChapters = chapters.filter((chapter) =>
        generatedChapterIndexes.has(chapter.index),
      );
      const { mergeIndex, scriptDocument: nextScriptDocument } =
        mergeChapterScriptPatchesToDocument({
          bundles: nextBundles,
          chapters: generatedChapters,
        });
      const nextScriptDocumentWithSourceTitle = {
        ...nextScriptDocument,
        script: {
          ...nextScriptDocument.script,
          metadata: {
            ...nextScriptDocument.script.metadata,
            source_title:
              nextScriptDocument.script.metadata.source_title ??
              novelSourceTitle ??
              undefined,
          },
        },
      };

      setScriptDocument(nextScriptDocumentWithSourceTitle);
      setChapterScriptBundles(nextBundles);
      await saveScriptDocument(nextScriptDocumentWithSourceTitle);
      await saveChapterScriptBundles(nextBundles);
      await saveScriptMergeIndex(mergeIndex);
      setScriptGenerationLoading(false);
    } catch (error) {
      setScriptGenerationError(
        error instanceof Error ? error.message : "剧本结构生成失败",
      );
      setScriptGenerationItems((items) =>
        items.map((item) =>
          item.status !== "done" && item.status !== "error"
            ? { ...item, status: "error" }
            : item,
        ),
      );
      setScriptGenerationLoading(false);
    }
  }

  return (
    <main className="grid h-dvh max-h-dvh grid-cols-[240px_minmax(420px,1fr)_400px] overflow-hidden bg-background">
      <aside className="flex min-h-0 flex-col border-r bg-sidebar p-4">
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <h1 className="text-sm font-medium">章节导航</h1>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => {
                    setIsSelectingChapters((value) => !value);
                    setSelectedChapterIndexes([]);
                  }}
                  size="icon-sm"
                  variant="ghost"
                  aria-label="选择章节"
                >
                  <Merge className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isSelectingChapters ? "取消选择" : "选择章节进行合并"}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  asChild
                  size="icon-sm"
                  variant="ghost"
                  aria-label="生成设置"
                >
                  <Link to="/workspace/settings">
                    <Settings className="size-4" />
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>生成设置</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {isSelectingChapters ? (
          <div className="mb-3 grid shrink-0 grid-cols-2 gap-2">
            <Button
              disabled={selectedChapterIndexes.length < 2}
              onClick={() => setMergeDialogOpen(true)}
              variant="outline"
            >
              合并
            </Button>
            <Button
              onClick={() => {
                setIsSelectingChapters(false);
                setSelectedChapterIndexes([]);
              }}
              variant="secondary"
            >
              取消
            </Button>
          </div>
        ) : null}

        <nav className="min-h-0 flex-1 space-y-2 overflow-auto">
          {chapters.map((chapter) => (
            <div
              key={chapter.index}
              className="flex items-center gap-2 rounded-md hover:bg-muted"
            >
              {isSelectingChapters ? (
                <Checkbox
                  checked={selectedChapterIndexes.includes(chapter.index)}
                  onCheckedChange={(checked) => {
                    setSelectedChapterIndexes((indexes) =>
                      checked
                        ? [...indexes, chapter.index]
                        : indexes.filter((index) => index !== chapter.index),
                    );
                  }}
                />
              ) : null}
              <Button
                asChild
                variant="ghost"
                className="min-w-0 flex-1 justify-start"
              >
                <Link to={`/workspace/chapters/${chapter.index}`}>
                  <span className="truncate">
                    {formatNovelChapterTitle(chapter)}
                  </span>
                </Link>
              </Button>
            </div>
          ))}
        </nav>

        <div className="grid shrink-0 grid-cols-2 gap-2 pt-3">
          <Button asChild variant="outline">
            <Link to="/upload">
              <RefreshCcw className="size-4" />
              重新上传
            </Link>
          </Button>
          <Button
            disabled={scriptGenerationLoading || chapters.length === 0}
            onClick={openScriptGenerationDialog}
            variant="outline"
          >
            <WandSparkles className="size-4" />
            生成
          </Button>
        </div>
      </aside>

      <section className="flex min-h-0 flex-col overflow-hidden border-r p-6">
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <h2 className="text-sm font-medium">剧本结构</h2>
          <Button asChild variant="outline">
            <Link to="/workspace/export">
              <Download className="size-4" />
              导出
            </Link>
          </Button>
        </div>

        <Card className="min-h-0 flex-1 overflow-auto">
          {scriptDocument ? (
            <ScriptStructurePanel
              chapters={chapters}
              onSaveScenes={handleUpdateScriptScenes}
              onSaveTitle={(title) => handleUpdateScriptMetadata({ title })}
              scriptDocument={scriptDocument}
            />
          ) : (
            <EmptyScriptStructure
              canGenerate={chapters.length > 0}
              onGenerate={openScriptGenerationDialog}
            />
          )}
        </Card>
      </section>

      <section className="min-h-0 overflow-auto bg-muted/20 p-6">
        <h2 className="mb-4 text-sm font-medium">工作台</h2>
        {isWorkspaceIndex ? (
          <WorkspaceOverview chapters={chapters} scriptDocument={scriptDocument} />
        ) : (
          <Outlet
            context={
              {
                chapters,
                chapterSceneSummaries,
                chapterSceneSummaryStatuses,
                scriptDocument,
                deleteChapter: handleDeleteChapter,
                generateChapterSceneSummary: handleGenerateChapterSceneSummary,
                renameChapter: handleRenameChapter,
                splitChapter: handleSplitChapter,
                updateChapterContent: handleUpdateChapterContent,
                updateScriptMetadata: handleUpdateScriptMetadata,
                updateScriptScenes: handleUpdateScriptScenes,
                updateScriptCharacter: handleUpdateScriptCharacter,
                mergeScriptCharacters: handleMergeScriptCharacters,
              } satisfies WorkspaceOutletContext
            }
          />
        )}
      </section>
      <Dialog open={mergeDialogOpen} onOpenChange={setMergeDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>合并章节</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-muted-foreground">
              已选择 {selectedChapterIndexes.length} 个章节
            </div>
            <Input
              onChange={(event) => setMergeTitle(event.target.value)}
              placeholder="新的章节标题"
              value={mergeTitle}
            />
          </div>
          <DialogFooter>
            <Button
              disabled={selectedChapterIndexes.length < 2 || !mergeTitle.trim()}
              onClick={handleMergeChapters}
            >
              确定
            </Button>
            <Button
              onClick={() => setMergeDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={scriptGenerationDialogOpen}
        onOpenChange={setScriptGenerationDialogOpen}
      >
        <DialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-2xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle>选择生成章节</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => setScriptGenerationFilter("all")}
                variant={
                  scriptGenerationFilter === "all" ? "default" : "outline"
                }
              >
                全部
              </Button>
              <Button
                onClick={() => setScriptGenerationFilter("ungenerated")}
                variant={
                  scriptGenerationFilter === "ungenerated"
                    ? "default"
                    : "outline"
                }
              >
                未生成
              </Button>
              <Button
                onClick={() => setScriptGenerationFilter("generated")}
                variant={
                  scriptGenerationFilter === "generated"
                    ? "default"
                    : "outline"
                }
              >
                已生成
              </Button>
              <Button
                onClick={() =>
                  setScriptGenerationChapterIndexes(
                    uniqueNumbers([
                      ...scriptGenerationChapterIndexes,
                      ...filteredGenerationChapters.map(
                        (chapter) => chapter.index,
                      ),
                    ]),
                  )
                }
                variant="outline"
              >
                全选
              </Button>
              <Button
                onClick={() =>
                  setScriptGenerationChapterIndexes((indexes) => {
                    const selectedIndexes = new Set(indexes);
                    const filteredIndexes = new Set(
                      filteredGenerationChapters.map(
                        (chapter) => chapter.index,
                      ),
                    );
                    const unchangedIndexes = indexes.filter(
                      (index) => !filteredIndexes.has(index),
                    );
                    const invertedIndexes = filteredGenerationChapters
                      .filter((chapter) => !selectedIndexes.has(chapter.index))
                      .map((chapter) => chapter.index);

                    return uniqueNumbers([
                      ...unchangedIndexes,
                      ...invertedIndexes,
                    ]);
                  })
                }
                variant="outline"
              >
                反选
              </Button>
              <Button
                onClick={() =>
                  setScriptGenerationChapterIndexes((indexes) => {
                    const filteredIndexes = new Set(
                      filteredGenerationChapters.map(
                        (chapter) => chapter.index,
                      ),
                    );

                    return indexes.filter(
                      (index) => !filteredIndexes.has(index),
                    );
                  })
                }
                variant="outline"
              >
                清空
              </Button>
              <div className="text-muted-foreground">
                已选择 {scriptGenerationChapterIndexes.length} /{" "}
                {chapters.length} 章，当前显示{" "}
                {filteredGenerationChapters.length} 章
              </div>
            </div>
            <div className="max-h-[calc(100dvh-14rem)] space-y-2 overflow-auto rounded-md border p-2">
              {filteredGenerationChapters.length > 0 ? (
                filteredGenerationChapters.map((chapter) => (
                  <label
                    className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 hover:bg-muted"
                    key={chapter.index}
                  >
                    <Checkbox
                      checked={scriptGenerationChapterIndexes.includes(
                        chapter.index,
                      )}
                      onCheckedChange={(checked) => {
                        setScriptGenerationChapterIndexes((indexes) =>
                          checked
                            ? uniqueNumbers([...indexes, chapter.index])
                            : indexes.filter(
                                (index) => index !== chapter.index,
                              ),
                        );
                      }}
                    />
                    <span className="min-w-0 truncate">
                      {formatNovelChapterTitle(chapter)}
                    </span>
                    <span className="ml-auto shrink-0 text-muted-foreground">
                      {generatedChapterIndexes.has(chapter.index)
                        ? "已生成"
                        : "未生成"}
                    </span>
                  </label>
                ))
              ) : (
                <div className="rounded-md px-3 py-6 text-center text-muted-foreground">
                  当前筛选条件下没有章节
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={scriptGenerationChapterIndexes.length === 0}
              onClick={() =>
                handleGenerateScriptStructure(scriptGenerationChapterIndexes)
              }
            >
              生成
            </Button>
            <Button
              onClick={() => setScriptGenerationDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {(scriptGenerationLoading || scriptGenerationError) ? (
        <LoadingOverlay
          description="正在根据所选章节生成角色、场景和剧本文本"
          error={scriptGenerationError}
          items={scriptGenerationItems}
          onCancel={
            scriptGenerationError
              ? () => setScriptGenerationError(null)
              : undefined
          }
          onRetry={
            scriptGenerationError
              ? () => handleGenerateScriptStructure(scriptGenerationChapterIndexes)
              : undefined
          }
          title={
            scriptGenerationError ? "剧本结构生成失败" : "正在生成剧本结构"
          }
        />
      ) : null}
    </main>
  );
}

function updateLoadingItemStatus(
  items: LoadingOverlayItem[],
  id: string | number,
  status: LoadingOverlayItem["status"],
) {
  return items.map((item) => (item.id === id ? { ...item, status } : item));
}

function uniqueNumbers(values: number[]) {
  return [...new Set(values)].sort((first, second) => first - second);
}

function mergeChapterScriptBundles(
  currentBundles: ChapterScriptGenerationBundle[],
  nextBundles: ChapterScriptGenerationBundle[],
) {
  const bundleMap = new Map(
    currentBundles.map((bundle) => [
      bundle.chapterScriptPatch.chapterIndex,
      bundle,
    ]),
  );

  for (const bundle of nextBundles) {
    bundleMap.set(bundle.chapterScriptPatch.chapterIndex, bundle);
  }

  return [...bundleMap.values()].sort(
    (first, second) =>
      first.chapterScriptPatch.chapterIndex -
      second.chapterScriptPatch.chapterIndex,
  );
}

function mergeScriptScenes(
  currentScenes: ScriptDocument["script"]["scenes"],
  nextScenes: ScriptDocument["script"]["scenes"],
) {
  const nextSceneMap = new Map(nextScenes.map((scene) => [scene.id, scene]));

  return currentScenes.map((scene) => nextSceneMap.get(scene.id) ?? scene);
}

function formatCharacterAliases(character: ScriptCharacter) {
  return character.aliases
    ?.map((alias) => `${alias.id} ${alias.name}`)
    .join(", ");
}

function mergeCharacterAliases(
  targetCharacter: ScriptCharacter,
  sourceCharacter: ScriptCharacter,
) {
  const aliases = [
    ...(targetCharacter.aliases ?? []),
    {
      id: sourceCharacter.id,
      name: sourceCharacter.name,
    },
    ...(sourceCharacter.aliases ?? []),
  ];
  const aliasMap = new Map<string, (typeof aliases)[number]>();

  for (const alias of aliases) {
    if (alias.id !== targetCharacter.id) {
      aliasMap.set(`${alias.id}:${alias.name}`, alias);
    }
  }

  return [...aliasMap.values()];
}

function uniqueStrings(values: string[]) {
  return [...new Set(values)];
}

function isSourceCharacterReference(
  value: { character: string; character_id?: string },
  sourceCharacter: ScriptCharacter,
) {
  if (value.character_id === sourceCharacter.id) {
    return true;
  }

  const sourceNames = new Set([
    sourceCharacter.name,
    ...(sourceCharacter.aliases?.map((alias) => alias.name) ?? []),
  ]);

  return sourceNames.has(value.character);
}

function mergeChapterSceneSummary(
  summaries: ChapterSceneSummaryList[],
  nextSummary: ChapterSceneSummaryList,
) {
  return [
    ...summaries.filter(
      (summary) => summary.chapter_index !== nextSummary.chapter_index,
    ),
    nextSummary,
  ].sort((first, second) => first.chapter_index - second.chapter_index);
}

function setChapterSummaryStatus(
  setStatuses: React.Dispatch<
    React.SetStateAction<Record<number, ChapterSceneSummaryStatus>>
  >,
  chapterIndex: number,
  status: ChapterSceneSummaryStatus,
) {
  setStatuses((statuses) => ({
    ...statuses,
    [chapterIndex]: status,
  }));
}

function WorkspaceOverview({
  chapters,
  scriptDocument,
}: {
  chapters: NovelChapter[];
  scriptDocument: ScriptDocument | null;
}) {
  const metadata = scriptDocument?.script.metadata;
  const adaptationNotes = scriptDocument?.script.adaptation_notes ?? [];
  const displayedChapterIndexes =
    metadata?.source_chapters ?? chapters.map((chapter) => chapter.index);

  return (
    <Card>
      <CardHeader>
        <CardTitle>剧本概览</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="章节数量" value={String(displayedChapterIndexes.length)} />
        <ChapterRangeField chapterIndexes={displayedChapterIndexes} />
        {metadata ? (
          <>
            <Field label="剧本标题" value={metadata.title} />
            {/* <Field label="原小说标题" value={metadata.source_title ?? "-"} /> */}
            <Field label="概要" value={metadata.logline ?? "-"} />
            {/* <Field
              label="改编说明"
              value={adaptationNotes.join(" / ") || "-"}
            /> */}
          </>
        ) : (
          <div className="rounded-md border p-3 text-muted-foreground">
            尚未生成剧本结构。点击左侧「生成」后，这里会显示初始剧本概览。
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ScriptStructurePanel({
  chapters,
  onSaveScenes,
  onSaveTitle,
  scriptDocument,
}: {
  chapters: NovelChapter[];
  onSaveScenes: (scenes: ScriptDocument["script"]["scenes"]) => void;
  onSaveTitle: (title: string) => void;
  scriptDocument: ScriptDocument;
}) {
  const { characters, metadata, scenes } = scriptDocument.script;
  const [showScenesByChapter, setShowScenesByChapter] = useState(true);
  const sceneGroups = groupScenesByChapter({
    chapters,
    chapterIndexes: metadata.source_chapters,
    scenes,
  });

  return (
    <>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>{metadata.title}</CardTitle>
          <ScriptEditorDialog
            characters={characters}
            chapters={chapters}
            defaultSceneOpen={false}
            editableTitle
            onSaveScenes={onSaveScenes}
            onSaveTitle={onSaveTitle}
            scenes={scenes}
            title={metadata.title}
            triggerLabel="查看整个剧本"
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <StructureCard
          title="元信息"
          detail={`${metadata.language} · v${metadata.version}`}
          route="/workspace/metadata"
        />
        <StructureList title="角色" detail={`${characters.length} 个角色`}>
          {characters.map((character) => (
            <Button
              asChild
              key={character.id}
              variant="ghost"
              className="h-auto w-full justify-start px-3 py-2"
            >
              <Link to={`/workspace/characters/${character.id}`}>
                <span className="grid text-left">
                  <span>
                    {character.id} · {character.name}
                  </span>
                  <span className="text-muted-foreground">
                    {formatCharacterRole(character.role)}
                    {character.aliases?.length
                      ? ` · aliases: ${formatCharacterAliases(character)}`
                      : ""}
                    {character.first_appearance
                      ? ` · first_appearance: ${character.first_appearance}`
                      : ""}
                  </span>
                </span>
              </Link>
            </Button>
          ))}
        </StructureList>
        <StructureList
          title="场景"
          detail={
            showScenesByChapter
              ? `${sceneGroups.length} 个章节 · ${scenes.length} 个场景`
              : `${scenes.length} 个场景`
          }
        >
          <div className="flex items-center gap-2 px-3 py-2">
            <Checkbox
              checked={showScenesByChapter}
              id="show-scenes-by-chapter"
              onCheckedChange={(checked) =>
                setShowScenesByChapter(checked === true)
              }
            />
            <Label
              className="cursor-pointer text-sm"
              htmlFor="show-scenes-by-chapter"
            >
              按章节显示
            </Label>
          </div>
          {showScenesByChapter ? (
            sceneGroups.map((group) => (
              <details
                className="group rounded-md border bg-background"
                key={group.chapterIndex}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                    <span className="truncate font-medium">
                      {group.chapterTitle}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {group.scenes.length} 个场景
                  </span>
                </summary>
                <div className="space-y-1 border-t p-1">
                  {group.scenes.length > 0 ? (
                    group.scenes.map((scene) => (
                      <SceneLinkButton key={scene.id} scene={scene} />
                    ))
                  ) : (
                    <div className="px-3 py-4 text-sm text-muted-foreground">
                      暂无场景
                    </div>
                  )}
                </div>
              </details>
            ))
          ) : (
            scenes.map((scene) => (
              <SceneLinkButton key={scene.id} scene={scene} />
            ))
          )}
        </StructureList>
      </CardContent>
    </>
  );
}

function SceneLinkButton({
  scene,
}: {
  scene: ScriptDocument["script"]["scenes"][number];
}) {
  return (
    <Button
      asChild
      variant="ghost"
      className="h-auto w-full justify-start px-3 py-2"
    >
      <Link to={`/workspace/scenes/${scene.id}`}>
        <span className="grid min-w-0 text-left">
          <span className="truncate">
            {scene.id} · {scene.title ?? "未命名场景"}
          </span>
          <span className="truncate text-muted-foreground">
            {scene.heading.interior_exterior ?? "UNKNOWN"} ·{" "}
            {scene.heading.location} · {scene.heading.time}
          </span>
        </span>
      </Link>
    </Button>
  );
}

function groupScenesByChapter({
  chapterIndexes,
  chapters,
  scenes,
}: {
  chapterIndexes: number[];
  chapters: NovelChapter[];
  scenes: ScriptDocument["script"]["scenes"];
}) {
  const chapterIndexSet = new Set(chapterIndexes);
  for (const scene of scenes) {
    for (const chapterIndex of scene.source_chapters) {
      chapterIndexSet.add(chapterIndex);
    }
  }

  return [...chapterIndexSet]
    .sort((first, second) => first - second)
    .map((chapterIndex) => {
      const chapter = chapters.find((item) => item.index === chapterIndex);

      return {
        chapterIndex,
        chapterTitle: chapter
          ? formatNovelChapterTitle(chapter)
          : `第 ${chapterIndex} 章`,
        scenes: scenes.filter((scene) =>
          scene.source_chapters.includes(chapterIndex),
        ),
      };
    });
}

function EmptyScriptStructure({
  canGenerate,
  onGenerate,
}: {
  canGenerate: boolean;
  onGenerate: () => void;
}) {
  return (
    <>
      <CardHeader>
        <CardTitle>尚未生成剧本结构</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border p-4 text-muted-foreground">
          {canGenerate
            ? "点击「生成」后，会根据当前章节正文和场景速览生成元信息、角色列表和场景列表。"
            : "请先上传或粘贴小说文本，完成章节拆分后再生成剧本结构。"}
        </div>
        <Button disabled={!canGenerate} onClick={onGenerate} variant="outline">
          <WandSparkles className="size-4" />
          生成剧本结构
        </Button>
      </CardContent>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}

function ChapterRangeField({
  chapterIndexes,
}: {
  chapterIndexes: number[];
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">原小说章节</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0 truncate">
          {formatChapterRanges(chapterIndexes)}
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              查看
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-md">
            <DialogHeader>
              <DialogTitle>原小说章节</DialogTitle>
            </DialogHeader>
            <div className="max-h-[calc(100dvh-9rem)] overflow-auto rounded-md border p-2">
              {chapterIndexes.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {chapterIndexes.map((chapterIndex) => (
                    <div
                      className="rounded-md bg-muted px-3 py-2 text-center"
                      key={chapterIndex}
                    >
                      第 {chapterIndex} 章
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-6 text-center text-muted-foreground">
                  暂无章节
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

function StructureList({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: React.ReactNode;
}) {
  return (
    <details className="rounded-md border bg-background">
      <summary className="cursor-pointer border-b px-4 py-3 marker:text-muted-foreground">
        <span className="font-medium">{title}</span>
        <span className="ml-2 text-muted-foreground">{detail}</span>
      </summary>
      <div className="space-y-1 p-1">{children}</div>
    </details>
  );
}

function StructureCard({
  title,
  detail,
  route,
}: {
  title: string;
  detail: string;
  route: string;
}) {
  return (
    <Button
      asChild
      variant="outline"
      className="h-14 w-full justify-between px-4"
    >
      <Link to={route}>
        <span className="grid text-left">
          <span className="font-medium">{title}</span>
          <span className="text-muted-foreground">{detail}</span>
        </span>
        <span className="text-primary">查看</span>
      </Link>
    </Button>
  );
}

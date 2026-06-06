import type { Route } from "./+types/workspace";
import type * as React from "react";
import {
  Download,
  Merge,
  RefreshCcw,
  ScrollText,
  WandSparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";

import { summarizeChapterScenes } from "~/lib/ai/summarize-chapter-scenes";
import { generateScriptStructureWithRetry } from "~/lib/ai/generate-script-structure";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import {
  clearScriptDocument,
  loadScriptDocument,
  saveScriptDocument,
} from "~/lib/script-workflow";
import {
  loadChapterSceneSummaries,
  loadNovelChapters,
  mergeNovelChapters,
  renameNovelChapter,
  saveChapterSceneSummaries,
  saveNovelChapters,
  splitNovelChapter,
} from "~/lib/novel/novel-workflow";
import type { ChapterSceneSummaryList, ScriptDocument } from "~/types/script";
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
import { LoadingOverlay } from "~/components/loading-overlay";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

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
};

export type ChapterSceneSummaryStatus =
  | "idle"
  | "pending"
  | "loading"
  | "done"
  | "error";

export default function Workspace() {
  const [scriptDocument, setScriptDocument] =
    useState<ScriptDocument | null>(null);
  const [chapters, setChapters] = useState<NovelChapter[]>([]);
  const [chapterSceneSummaries, setChapterSceneSummaries] = useState<
    ChapterSceneSummaryList[]
  >([]);
  const [chapterSceneSummaryStatuses, setChapterSceneSummaryStatuses] =
    useState<Record<number, ChapterSceneSummaryStatus>>({});
  const [hasStoredNovelChapters, setHasStoredNovelChapters] = useState(false);
  const [isSelectingChapters, setIsSelectingChapters] = useState(false);
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergeTitle, setMergeTitle] = useState("");
  const [scriptGenerationError, setScriptGenerationError] = useState<
    string | null
  >(null);
  const [scriptGenerationLoading, setScriptGenerationLoading] = useState(false);
  const [selectedChapterIndexes, setSelectedChapterIndexes] = useState<
    number[]
  >([]);
  const summaryRunIdRef = useRef(0);
  const summaryTaskStartedRef = useRef(false);
  const location = useLocation();
  const isWorkspaceIndex = location.pathname === "/workspace";

  useEffect(() => {
    let cancelled = false;

    async function loadWorkspaceData() {
      const [storedScript, storedChapters, storedSummaries] =
        await Promise.all([
          loadScriptDocument(),
          loadNovelChapters(),
          loadChapterSceneSummaries(),
        ]);

      if (cancelled) {
        return;
      }

      const hasStoredChapters = storedChapters.length > 0;
      const nextChapters = hasStoredChapters ? storedChapters : [];

      if (storedScript) {
        setScriptDocument(storedScript);
      }

      setHasStoredNovelChapters(hasStoredChapters);
      setChapters(nextChapters);
      setChapterSceneSummaries(storedSummaries);

      const summarizedChapterIndexes = new Set(
        storedSummaries.map((summary) => summary.chapter_index),
      );
      setChapterSceneSummaryStatuses(
        Object.fromEntries(
          nextChapters.map((chapter) => [
            chapter.index,
            hasStoredChapters && summarizedChapterIndexes.has(chapter.index)
              ? "done"
              : hasStoredChapters
                ? "pending"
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

  useEffect(() => {
    if (!hasStoredNovelChapters || summaryTaskStartedRef.current) {
      return;
    }

    const pendingChapters = chapters.filter(
      (chapter) => chapterSceneSummaryStatuses[chapter.index] === "pending",
    );

    if (pendingChapters.length === 0) {
      return;
    }

    summaryTaskStartedRef.current = true;
    const summaryRunId = summaryRunIdRef.current + 1;
    summaryRunIdRef.current = summaryRunId;

    void summarizeChapterScenes(pendingChapters, {
      concurrency: 3,
      onChapterComplete: (_chapter, summary) => {
        if (summaryRunIdRef.current !== summaryRunId) {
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
      },
      onChapterError: (chapter) => {
        if (summaryRunIdRef.current !== summaryRunId) {
          return;
        }

        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "error",
        );
      },
      onChapterStart: (chapter) => {
        if (summaryRunIdRef.current !== summaryRunId) {
          return;
        }

        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "loading",
        );
      },
      onProgress: (_completed, _total, chapter) => {
        if (summaryRunIdRef.current !== summaryRunId) {
          return;
        }

        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "done",
        );
      },
    })
      .catch((error) => {
        console.error(`Background scene summary failed: ${error}`);
      })
      .finally(() => {
        if (summaryRunIdRef.current === summaryRunId) {
          summaryTaskStartedRef.current = false;
        }
      });
  }, [chapters, chapterSceneSummaryStatuses]);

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

  function resetChapters(nextChapters: NovelChapter[]) {
    summaryRunIdRef.current += 1;
    summaryTaskStartedRef.current = false;
    setChapters(nextChapters);
    setScriptDocument(null);
    void clearScriptDocument();
    setHasStoredNovelChapters(true);
    void saveNovelChapters(nextChapters);
    setChapterSceneSummaries([]);
    void saveChapterSceneSummaries([]);
    setChapterSceneSummaryStatuses(
      Object.fromEntries(
        nextChapters.map((chapter) => [chapter.index, "pending"]),
      ),
    );
  }

  async function handleGenerateScriptStructure() {
    setScriptGenerationError(null);
    setScriptGenerationLoading(true);

    try {
      const nextScriptDocument = await generateScriptStructureWithRetry({
        chapterSceneSummaries,
        chapters,
      });

      setScriptDocument(nextScriptDocument);
      await saveScriptDocument(nextScriptDocument);
      setScriptGenerationLoading(false);
    } catch (error) {
      setScriptGenerationError(
        error instanceof Error ? error.message : "剧本结构生成失败",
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
                  <span className="truncate">{chapter.title}</span>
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
            onClick={handleGenerateScriptStructure}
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
            <ScriptStructurePanel scriptDocument={scriptDocument} />
          ) : (
            <EmptyScriptStructure
              canGenerate={chapters.length > 0}
              onGenerate={handleGenerateScriptStructure}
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
                renameChapter: handleRenameChapter,
                splitChapter: handleSplitChapter,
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
      {(scriptGenerationLoading || scriptGenerationError) ? (
        <LoadingOverlay
          description="正在根据章节正文和场景速览生成初始剧本结构"
          error={scriptGenerationError}
          onCancel={
            scriptGenerationError
              ? () => setScriptGenerationError(null)
              : undefined
          }
          onRetry={scriptGenerationError ? handleGenerateScriptStructure : undefined}
          title={
            scriptGenerationError ? "剧本结构生成失败" : "正在生成剧本结构"
          }
        />
      ) : null}
    </main>
  );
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>剧本概览</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="章节数量" value={String(chapters.length)} />
        <Field
          label="原小说章节"
          value={chapters.map((chapter) => chapter.index).join(", ")}
        />
        {metadata ? (
          <>
            <Field label="剧本标题" value={metadata.title} />
            <Field label="原小说标题" value={metadata.source_title ?? "-"} />
            <Field label="概要" value={metadata.logline ?? "-"} />
            <Field
              label="改编说明"
              value={adaptationNotes.join(" / ") || "-"}
            />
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
  scriptDocument,
}: {
  scriptDocument: ScriptDocument;
}) {
  const { characters, metadata, scenes } = scriptDocument.script;

  return (
    <>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>{metadata.title}</CardTitle>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ScrollText className="size-4" />
                查看整个剧本
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-5xl">
              <DialogHeader>
                <DialogTitle>{metadata.title}</DialogTitle>
              </DialogHeader>
              <div className="max-h-[calc(100dvh-9rem)] overflow-auto rounded-md border bg-background px-8 py-6">
                <FullScript scriptDocument={scriptDocument} />
              </div>
            </DialogContent>
          </Dialog>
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
                    {character.role ?? "unknown"}
                    {character.first_appearance
                      ? ` · first_appearance: ${character.first_appearance}`
                      : ""}
                  </span>
                </span>
              </Link>
            </Button>
          ))}
        </StructureList>
        <StructureList title="场景" detail={`${scenes.length} 个场景`}>
          {scenes.map((scene) => (
            <Button
              asChild
              key={scene.id}
              variant="ghost"
              className="h-auto w-full justify-start px-3 py-2"
            >
              <Link to={`/workspace/scenes/${scene.id}`}>
                <span className="grid text-left">
                  <span>
                    {scene.id} · {scene.title ?? "未命名场景"}
                  </span>
                  <span className="text-muted-foreground">
                    {scene.heading.interior_exterior ?? "UNKNOWN"} ·{" "}
                    {scene.heading.location} · {scene.heading.time}
                  </span>
                </span>
              </Link>
            </Button>
          ))}
        </StructureList>
      </CardContent>
    </>
  );
}

function FullScript({ scriptDocument }: { scriptDocument: ScriptDocument }) {
  const { metadata, scenes } = scriptDocument.script;

  return (
    <article className="mx-auto max-w-3xl font-mono text-sm leading-7">
      <section className="mb-12 flex min-h-96 flex-col items-center justify-center text-center">
        <h1 className="text-lg font-semibold uppercase tracking-normal">
          {metadata.title}
        </h1>
        {metadata.source_title ? (
          <p className="mt-6 text-muted-foreground">
            改编自《{metadata.source_title}》
          </p>
        ) : null}
      </section>

      <div className="space-y-10">
        {scenes.map((scene) => (
          <section key={scene.id} className="space-y-5">
            <h2 className="font-semibold uppercase tracking-normal">
              {scene.heading.interior_exterior ?? "UNKNOWN"}.{" "}
              {scene.heading.location} - {scene.heading.time}
            </h2>
            {scene.title ? (
              <p className="text-muted-foreground">{scene.title}</p>
            ) : null}
            <ScriptTimeline items={scene.timeline} />
            {scene.transition && scene.transition !== "NONE" ? (
              <p className="text-right font-semibold uppercase tracking-normal">
                {scene.transition}.
              </p>
            ) : null}
          </section>
        ))}
      </div>
    </article>
  );
}

function ScriptTimeline({
  items,
}: {
  items: ScriptDocument["script"]["scenes"][number]["timeline"];
}) {
  return (
    <div className="space-y-5">
      {items.map((item, index) =>
        item.type === "action" ? (
          <p key={`${item.type}-${index}`} className="whitespace-pre-wrap">
            {item.text}
          </p>
        ) : (
          <div
            key={`${item.type}-${index}`}
            className="mx-auto max-w-md text-center"
          >
            <div className="font-semibold uppercase tracking-normal">
              {item.character}
            </div>
            {item.parenthetical ? (
              <div className="text-muted-foreground">({item.parenthetical})</div>
            ) : null}
            <div className="whitespace-pre-wrap text-left">{item.line}</div>
          </div>
        ),
      )}
    </div>
  );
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

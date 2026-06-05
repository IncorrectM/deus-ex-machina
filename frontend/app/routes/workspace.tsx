import type { Route } from "./+types/workspace";
import type * as React from "react";
import { Download, RefreshCcw, Settings, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";

import { summarizeChapterScenes } from "~/lib/ai/summarize-chapter-scenes";
import type { NovelChapter } from "~/lib/novel/chapter-splitter";
import { sampleScript } from "~/lib/script-sample";
import {
  loadChapterSceneSummaries,
  loadNovelChapters,
  saveChapterSceneSummaries,
} from "~/lib/novel/novel-workflow";
import type { ChapterSceneSummaryList } from "~/types/script";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export function meta({}: Route.MetaArgs) {
  return [{ title: "工作台 | Deus Ex Machina" }];
}

export type WorkspaceOutletContext = {
  chapters: NovelChapter[];
  chapterSceneSummaries: ChapterSceneSummaryList[];
  chapterSceneSummaryStatuses: Record<number, ChapterSceneSummaryStatus>;
};

export type ChapterSceneSummaryStatus =
  | "idle"
  | "pending"
  | "loading"
  | "done"
  | "error";

const fallbackChapters: NovelChapter[] = sampleScript.script.metadata.source_chapters.map(
  (chapter) => ({
    index: chapter,
    title: `第 ${chapter} 章`,
    content: "尚未上传或粘贴小说正文。",
  }),
);

export default function Workspace() {
  const { metadata, characters, scenes, adaptation_notes } = sampleScript.script;
  const [chapters, setChapters] = useState<NovelChapter[]>(fallbackChapters);
  const [chapterSceneSummaries, setChapterSceneSummaries] = useState<
    ChapterSceneSummaryList[]
  >([]);
  const [chapterSceneSummaryStatuses, setChapterSceneSummaryStatuses] =
    useState<Record<number, ChapterSceneSummaryStatus>>({});
  const summaryTaskStartedRef = useRef(false);
  const location = useLocation();
  const isWorkspaceIndex = location.pathname === "/workspace";

  useEffect(() => {
    const storedChapters = loadNovelChapters();
    const nextChapters =
      storedChapters.length > 0 ? storedChapters : fallbackChapters;
    const storedSummaries = loadChapterSceneSummaries();

    setChapters(nextChapters);
    setChapterSceneSummaries(storedSummaries);

    const summarizedChapterIndexes = new Set(
      storedSummaries.map((summary) => summary.chapter_index),
    );
    setChapterSceneSummaryStatuses(
      Object.fromEntries(
        nextChapters.map((chapter) => [
          chapter.index,
          summarizedChapterIndexes.has(chapter.index) ? "done" : "pending",
        ]),
      ),
    );

    if (summaryTaskStartedRef.current || storedChapters.length === 0) {
      return;
    }

    const pendingChapters = nextChapters.filter(
      (chapter) => !summarizedChapterIndexes.has(chapter.index),
    );

    if (pendingChapters.length === 0) {
      return;
    }

    summaryTaskStartedRef.current = true;
    void summarizeChapterScenes(pendingChapters, {
      concurrency: 3,
      onChapterComplete: (_chapter, summary) => {
        setChapterSceneSummaries((currentSummaries) => {
          const nextSummaries = mergeChapterSceneSummary(
            currentSummaries,
            summary,
          );
          saveChapterSceneSummaries(nextSummaries);
          return nextSummaries;
        });
      },
      onChapterError: (chapter) => {
        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "error",
        );
      },
      onChapterStart: (chapter) => {
        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "loading",
        );
      },
      onProgress: (_completed, _total, chapter) => {
        setChapterSummaryStatus(
          setChapterSceneSummaryStatuses,
          chapter.index,
          "done",
        );
      },
    }).catch((error) => {
      console.error(`Background scene summary failed: ${error}`);
    });
  }, []);

  return (
    <main className="grid min-h-dvh grid-cols-[240px_minmax(420px,1fr)_400px] bg-background">
      <aside className="flex min-h-dvh flex-col border-r bg-sidebar p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-sm font-medium">章节导航</h1>
          <Button asChild variant="ghost" size="icon-sm" aria-label="生成设置">
            <Link to="/workspace/settings">
              <Settings className="size-4" />
            </Link>
          </Button>
        </div>

        <nav className="flex-1 space-y-2">
          {chapters.map((chapter) => (
            <Button
              asChild
              key={chapter.index}
              variant="ghost"
              className="w-full justify-start"
            >
              <Link to={`/workspace/chapters/${chapter.index}`}>
                {chapter.title}
              </Link>
            </Button>
          ))}
        </nav>

        <div className="grid grid-cols-2 gap-2">
          <Button asChild variant="outline">
            <Link to="/upload">
              <RefreshCcw className="size-4" />
              重新上传
            </Link>
          </Button>
          <Button variant="outline">
            <WandSparkles className="size-4" />
            生成
          </Button>
        </div>
      </aside>

      <section className="border-r p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium">剧本结构</h2>
          <Button asChild variant="outline">
            <Link to="/workspace/export">
              <Download className="size-4" />
              导出
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{metadata.title}</CardTitle>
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
        </Card>
      </section>

      <section className="bg-muted/20 p-6">
        <h2 className="mb-4 text-sm font-medium">工作台</h2>
        {isWorkspaceIndex ? (
          <WorkspaceOverview chapters={chapters} />
        ) : (
          <Outlet
            context={
              {
                chapters,
                chapterSceneSummaries,
                chapterSceneSummaryStatuses,
              } satisfies WorkspaceOutletContext
            }
          />
        )}
      </section>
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

function WorkspaceOverview({ chapters }: { chapters: NovelChapter[] }) {
  const { metadata, adaptation_notes } = sampleScript.script;

  return (
    <Card>
      <CardHeader>
        <CardTitle>剧本概览</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="title" value={metadata.title} />
        <Field label="source_title" value={metadata.source_title ?? "-"} />
        <Field
          label="source_chapters"
          value={chapters.map((chapter) => chapter.index).join(", ")}
        />
        <Field label="chapter_count" value={String(chapters.length)} />
        <Field label="logline" value={metadata.logline ?? "-"} />
        <Field
          label="adaptation_notes"
          value={(adaptation_notes ?? []).join(" / ") || "-"}
        />
      </CardContent>
    </Card>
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
    <div className="rounded-md border bg-background">
      <div className="border-b px-4 py-3">
        <div className="font-medium">{title}</div>
        <div className="text-muted-foreground">{detail}</div>
      </div>
      <div className="space-y-1 p-1">{children}</div>
    </div>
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

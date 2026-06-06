import type { Route } from "./+types/chapter";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  Pencil,
  Scissors,
  Trash2,
  WandSparkles,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router";

import { formatNovelChapterTitle } from "~/lib/novel/chapter-splitter";
import type {
  ChapterSceneSummaryStatus,
  WorkspaceOutletContext,
} from "~/routes/workspace";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

export default function ChapterInspector({ params }: Route.ComponentProps) {
  const navigate = useNavigate();
  const {
    chapterSceneSummaries,
    chapterSceneSummaryStatuses,
    chapters,
    deleteChapter,
    generateChapterSceneSummary,
    renameChapter,
    splitChapter,
    updateChapterContent,
  } = useOutletContext<WorkspaceOutletContext>();
  const chapterId = Number(params.chapterId);
  const chapter = chapters.find((item) => item.index === chapterId);
  const chapterPosition = chapters.findIndex((item) => item.index === chapterId);
  const previousChapter = chapterPosition > 0 ? chapters[chapterPosition - 1] : null;
  const nextChapter =
    chapterPosition >= 0 && chapterPosition < chapters.length - 1
      ? chapters[chapterPosition + 1]
      : null;
  const sceneSummary = chapterSceneSummaries.find(
    (item) => item.chapter_index === chapterId,
  );
  const sceneSummaryStatus = chapterSceneSummaryStatuses[chapterId] ?? "idle";
  const displayTitle = chapter
    ? formatNovelChapterTitle(chapter)
    : `第 ${params.chapterId} 章`;
  const [contentDialogOpen, setContentDialogOpen] = useState(false);
  const [contentDraft, setContentDraft] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTitle, setRenameTitle] = useState("");
  const [splitDialogOpen, setSplitDialogOpen] = useState(false);
  const [firstContent, setFirstContent] = useState("");
  const [firstTitle, setFirstTitle] = useState("");
  const [secondContent, setSecondContent] = useState("");
  const [secondTitle, setSecondTitle] = useState("");

  useEffect(() => {
    setRenameTitle(chapter?.title ?? "");
    setFirstTitle(chapter?.title ? `${chapter.title} 上` : "上");
    setSecondTitle(chapter?.title ? `${chapter.title} 下` : "下");
    setFirstContent(chapter?.content ?? "");
    setSecondContent("");
    setContentDraft(chapter?.content ?? "");
  }, [chapter]);

  function handleRenameChapter() {
    if (!renameTitle.trim()) {
      return;
    }

    renameChapter(chapterId, renameTitle.trim());
    setRenameDialogOpen(false);
  }

  function handleSplitChapter() {
    if (
      !firstTitle.trim() ||
      !firstContent.trim() ||
      !secondTitle.trim() ||
      !secondContent.trim()
    ) {
      return;
    }

    splitChapter(chapterId, [
      { title: firstTitle.trim(), content: firstContent.trim() },
      { title: secondTitle.trim(), content: secondContent.trim() },
    ]);
    setSplitDialogOpen(false);
  }

  function handleUpdateChapterContent() {
    if (!chapter || contentDraft === chapter.content) {
      return;
    }

    updateChapterContent(chapterId, contentDraft);
    setContentDialogOpen(false);
  }

  function handleDeleteChapter() {
    const fallbackRoute = nextChapter
      ? `/workspace/chapters/${nextChapter.index - 1}`
      : previousChapter
        ? `/workspace/chapters/${previousChapter.index}`
        : "/workspace";

    deleteChapter(chapterId);
    setDeleteDialogOpen(false);
    navigate(fallbackRoute);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col items-start justify-between gap-3">
          <CardTitle>{displayTitle}</CardTitle>
          <div className="flex w-full flex-row flex-wrap justify-end gap-2">
            <Button
              disabled={!chapter}
              onClick={() => setRenameDialogOpen(true)}
              variant="outline"
            >
              <Pencil className="size-4" />
              改名
            </Button>
            <Button
              disabled={!chapter}
              onClick={() => setContentDialogOpen(true)}
              variant="outline"
            >
              <Pencil className="size-4" />
              内容
            </Button>
            <Button
              disabled={!chapter}
              onClick={() => setSplitDialogOpen(true)}
              variant="outline"
            >
              <Scissors className="size-4" />
              拆分
            </Button>
            <Button
              disabled={!chapter}
              onClick={() => setDeleteDialogOpen(true)}
              variant="destructive"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="章节" value={displayTitle} />
        <TextField label="内容" value={chapter?.content ?? "-"} />
        <ScenePreviewList
          onGenerate={() => generateChapterSceneSummary(chapterId)}
          scenes={sceneSummary?.scenes ?? []}
          status={sceneSummaryStatus}
        />
        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <Button
            asChild={Boolean(previousChapter)}
            disabled={!previousChapter}
            variant="outline"
          >
            {previousChapter ? (
              <Link to={`/workspace/chapters/${previousChapter.index}`}>
                <ArrowLeft className="size-4" />
                上一章
              </Link>
            ) : (
              <>
                <ArrowLeft className="size-4" />
                上一章
              </>
            )}
          </Button>
          <Button
            asChild={Boolean(nextChapter)}
            disabled={!nextChapter}
            variant="outline"
          >
            {nextChapter ? (
              <Link to={`/workspace/chapters/${nextChapter.index}`}>
                下一章
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                下一章
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>修改章节标题</DialogTitle>
          </DialogHeader>
          <Input
            onChange={(event) => setRenameTitle(event.target.value)}
            placeholder="新的章节标题"
            value={renameTitle}
          />
          <DialogFooter>
            <Button
              disabled={!renameTitle.trim()}
              onClick={handleRenameChapter}
            >
              确定
            </Button>
            <Button
              onClick={() => setRenameDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={contentDialogOpen} onOpenChange={setContentDialogOpen}>
        <DialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-3xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle>修改章节内容</DialogTitle>
          </DialogHeader>
          <Textarea
            className="h-[min(60dvh,32rem)] min-h-80 resize-none"
            onChange={(event) => setContentDraft(event.target.value)}
            placeholder="章节内容"
            value={contentDraft}
          />
          <DialogFooter>
            <Button
              disabled={!chapter || contentDraft === chapter.content}
              onClick={handleUpdateChapterContent}
            >
              确定
            </Button>
            <Button
              onClick={() => setContentDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={splitDialogOpen} onOpenChange={setSplitDialogOpen}>
        <DialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-3xl"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle>拆分章节</DialogTitle>
          </DialogHeader>
          <div className="grid max-h-[calc(100dvh-12rem)] gap-4 overflow-auto md:grid-cols-2">
            <div className="space-y-2">
              <Input
                onChange={(event) => setFirstTitle(event.target.value)}
                placeholder="第一段标题"
                value={firstTitle}
              />
              <Textarea
                className="h-80 min-h-80"
                onChange={(event) => setFirstContent(event.target.value)}
                placeholder="第一段内容"
                value={firstContent}
              />
            </div>
            <div className="space-y-2">
              <Input
                onChange={(event) => setSecondTitle(event.target.value)}
                placeholder="第二段标题"
                value={secondTitle}
              />
              <Textarea
                className="h-80 min-h-80"
                onChange={(event) => setSecondContent(event.target.value)}
                placeholder="第二段内容"
                value={secondContent}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={
                !firstTitle.trim() ||
                !firstContent.trim() ||
                !secondTitle.trim() ||
                !secondContent.trim()
              }
              onClick={handleSplitChapter}
            >
              确定
            </Button>
            <Button
              onClick={() => setSplitDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>删除章节</DialogTitle>
          </DialogHeader>
          <div className="text-muted-foreground">
            确定删除“{displayTitle}”？删除后章节会重新编号，已有场景速览和剧本结构会清空。
          </div>
          <DialogFooter>
            <Button onClick={handleDeleteChapter} variant="destructive">
              删除
            </Button>
            <Button
              onClick={() => setDeleteDialogOpen(false)}
              variant="secondary"
            >
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ScenePreviewList({
  onGenerate,
  scenes,
  status,
}: {
  onGenerate: () => void;
  scenes: NonNullable<
    WorkspaceOutletContext["chapterSceneSummaries"][number]
  >["scenes"];
  status: ChapterSceneSummaryStatus;
}) {
  const isLoading = status === "loading";
  const hasScenes = scenes.length > 0;

  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-muted-foreground">场景速览</div>
        <div className="flex items-center gap-2">
          <ScenePreviewStatus status={status} />
          <Button disabled={isLoading} onClick={onGenerate} variant="outline">
            {isLoading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <WandSparkles className="size-4" />
            )}
            {hasScenes ? "重新生成" : status === "error" ? "重试" : "生成"}
          </Button>
        </div>
      </div>
      <div className="mt-2 space-y-2">
        {hasScenes ? (
          scenes.map((scene, index) => (
            <details
              key={`${scene.title}-${index}`}
              className="rounded-md border bg-background px-3 py-2"
            >
              <summary className="cursor-pointer font-medium">
                {index + 1}. {scene.title}
              </summary>
              <div className="mt-2 space-y-2">
                <div className="text-muted-foreground">
                  {[scene.location, scene.time].filter(Boolean).join(" · ") ||
                    "地点/时间未明确"}
                </div>
                <div>{scene.summary}</div>
                {scene.characters.length > 0 ? (
                  <div className="text-muted-foreground">
                    人物：{scene.characters.join("、")}
                  </div>
                ) : null}
              </div>
            </details>
          ))
        ) : (
          <div className="text-muted-foreground">
            {status === "error"
              ? "场景速览生成失败，可重试"
              : status === "loading"
                ? "场景速览正在生成"
                : "暂无场景速览，点击生成按钮创建"}
          </div>
        )}
      </div>
    </div>
  );
}

function ScenePreviewStatus({
  status,
}: {
  status: ChapterSceneSummaryStatus;
}) {
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <CheckCircle2 className="size-4 text-primary" />
        已完成
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1 text-destructive">
        <XCircle className="size-4" />
        失败
      </span>
    );
  }

  if (status === "loading") {
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin text-primary" />
        生成中
      </span>
    );
  }

  return null;
}

function TextField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <div className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap">{value}</div>
    </div>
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

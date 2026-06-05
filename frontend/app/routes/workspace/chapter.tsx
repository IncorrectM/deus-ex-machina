import type { Route } from "./+types/chapter";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { useOutletContext } from "react-router";

import type {
  ChapterSceneSummaryStatus,
  WorkspaceOutletContext,
} from "~/routes/workspace";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function ChapterInspector({ params }: Route.ComponentProps) {
  const { chapterSceneSummaries, chapterSceneSummaryStatuses, chapters } =
    useOutletContext<WorkspaceOutletContext>();
  const chapterId = Number(params.chapterId);
  const chapter = chapters.find((item) => item.index === chapterId);
  const sceneSummary = chapterSceneSummaries.find(
    (item) => item.chapter_index === chapterId,
  );
  const sceneSummaryStatus = chapterSceneSummaryStatuses[chapterId] ?? "idle";

  return (
    <Card>
      <CardHeader>
        <CardTitle>{chapter?.title ?? `第 ${params.chapterId} 章`}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="章节" value={`第 ${params.chapterId} 章`} />
        <TextField label="内容" value={chapter?.content ?? "-"} />
        <ScenePreviewList
          scenes={sceneSummary?.scenes ?? []}
          status={sceneSummaryStatus}
        />
      </CardContent>
    </Card>
  );
}

function ScenePreviewList({
  scenes,
  status,
}: {
  scenes: NonNullable<
    WorkspaceOutletContext["chapterSceneSummaries"][number]
  >["scenes"];
  status: ChapterSceneSummaryStatus;
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-muted-foreground">场景速览</div>
        <ScenePreviewStatus status={status} />
      </div>
      <div className="mt-2 space-y-2">
        {scenes.length > 0 ? (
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
              ? "场景速览生成失败"
              : status === "loading" || status === "pending"
                ? "场景速览正在后台生成"
                : "暂无场景速览"}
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

  if (status === "pending") {
    return <span className="text-muted-foreground">等待中</span>;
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

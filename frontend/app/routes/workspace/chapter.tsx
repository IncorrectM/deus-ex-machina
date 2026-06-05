import type { Route } from "./+types/chapter";
import { useOutletContext } from "react-router";

import { sampleScript } from "~/lib/script-sample";
import type { WorkspaceOutletContext } from "~/routes/workspace";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function ChapterInspector({ params }: Route.ComponentProps) {
  const { chapters } = useOutletContext<WorkspaceOutletContext>();
  const chapterId = Number(params.chapterId);
  const chapter = chapters.find((item) => item.index === chapterId);
  const scenes = sampleScript.script.scenes.filter((scene) =>
    scene.source_chapters.includes(chapterId),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{chapter?.title ?? `第 ${params.chapterId} 章`}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="章节" value={`第 ${params.chapterId} 章`} />
        <TextField label="内容" value={chapter?.content ?? "-"} />
        <Field label="场景数量" value={String(scenes.length)} />
        <div className="space-y-2">
          {scenes.map((scene) => (
            <div key={scene.id} className="rounded-md border p-3">
              <div className="font-medium">
                {scene.id} · {scene.title ?? "未命名场景"}
              </div>
              <div className="mt-1 text-muted-foreground">
                {scene.heading.interior_exterior ?? "UNKNOWN"} ·{" "}
                {scene.heading.location} · {scene.heading.time}
              </div>
              <div className="mt-2">{scene.summary ?? "-"}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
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

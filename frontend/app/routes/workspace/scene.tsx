import type { Route } from "./+types/scene";
import { ScrollText } from "lucide-react";
import { useOutletContext } from "react-router";

import { formatChapterRanges } from "~/lib/script-display";
import type { WorkspaceOutletContext } from "~/routes/workspace";
import type { SceneTimelineItem } from "~/types/script";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";

export default function SceneInspector({ params }: Route.ComponentProps) {
  const { scriptDocument } = useOutletContext<WorkspaceOutletContext>();
  if (!scriptDocument) {
    return <EmptyInspector title="场景信息" />;
  }

  const scene =
    scriptDocument.script.scenes.find((item) => item.id === params.sceneId) ??
    scriptDocument.script.scenes[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>scene</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-row flex-wrap gap-3">
          <div  className="flex-1 min-w-0">
            <Field label="id" value={scene.id} />
          </div>
          <div  className="flex-1 min-w-0">
            <Field label="标题" value={scene.title ?? "-"} />
          </div>
          <div  className="flex-1 min-w-0">
            <Field
              label="原小说章节"
              value={formatChapterRanges(scene.source_chapters)}
            />
          </div>
        </div>
        <Field
          label="标题信息"
          value={`${scene.heading.interior_exterior ?? "UNKNOWN"} · ${scene.heading.location} · ${scene.heading.time}`}
        />
        <Field label="概要" value={scene.summary ?? "-"} />
        <Field
          label="在场角色"
          value={
            scene.characters_present
              .map((characterId) =>
                getCharacterName(scriptDocument, characterId),
              )
              .join(", ") || "-"
          }
        />
        <TimelineField items={scene.timeline} />
        <ListField label="动作" items={scene.action} />
        <ListField
          label="对白"
          items={(scene.dialogue ?? []).map((line) =>
            [
              line.character,
              line.parenthetical ? `(${line.parenthetical})` : undefined,
              line.line,
            ]
              .filter(Boolean)
              .join(": "),
          )}
        />
        <Field label="转场" value={scene.transition ?? "NONE"} />
      </CardContent>
    </Card>
  );
}

function TimelineField({ items }: { items: SceneTimelineItem[] }) {
  return (
    <div className="rounded-md border p-3">
      <div className="mb-2 text-muted-foreground">时间线 · {items.length}</div>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">
            <ScrollText className="size-4" />
            查看剧本
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>剧本时间线</DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(100dvh-9rem)] overflow-auto rounded-md border bg-background px-6 py-5">
            <ScriptTimeline items={items} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ScriptTimeline({ items }: { items: SceneTimelineItem[] }) {
  return (
    <div className="mx-auto max-w-2xl space-y-5 font-mono text-sm leading-7">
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

function getCharacterName(
  scriptDocument: NonNullable<WorkspaceOutletContext["scriptDocument"]>,
  characterId: string,
) {
  return (
    scriptDocument.script.characters.find(
      (character) => character.id === characterId,
    )?.name ?? characterId
  );
}

function EmptyInspector({ title }: { title: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border p-3 text-muted-foreground">
          尚未生成剧本结构。点击左侧「生成」后再查看这里。
        </div>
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

function ListField({ label, items }: { label: string; items: string[] }) {
  return (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer text-muted-foreground">
        {label} · {items.length}
      </summary>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {items.length > 0 ? (
          items.map((item) => <li key={item}>{item}</li>)
        ) : (
          <li>-</li>
        )}
      </ul>
    </details>
  );
}

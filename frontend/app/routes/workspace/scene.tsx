import type { Route } from "./+types/scene";
import { useOutletContext } from "react-router";

import { ScriptEditorDialog } from "~/components/script-editor-dialog";
import { formatChapterRanges } from "~/lib/script-display";
import type { WorkspaceOutletContext } from "~/routes/workspace";
import type { ScriptScene } from "~/types/script";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function SceneInspector({ params }: Route.ComponentProps) {
  const { scriptDocument, updateScriptScenes } =
    useOutletContext<WorkspaceOutletContext>();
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
        <TimelineField
          characters={scriptDocument.script.characters}
          onSaveScenes={updateScriptScenes}
          scene={scene}
        />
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

function TimelineField({
  characters,
  onSaveScenes,
  scene,
}: {
  characters: NonNullable<
    WorkspaceOutletContext["scriptDocument"]
  >["script"]["characters"];
  onSaveScenes: (scenes: ScriptScene[]) => void;
  scene: ScriptScene;
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="mb-2 text-muted-foreground">
        时间线 · {scene.timeline.length}
      </div>
      <ScriptEditorDialog
        characters={characters}
        onSaveScenes={onSaveScenes}
        scenes={[scene]}
        title={scene.title ?? scene.id}
        triggerLabel="查看剧本"
      />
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

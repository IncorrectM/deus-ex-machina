import type { Route } from "./+types/scene";
import { useOutletContext } from "react-router";

import type { WorkspaceOutletContext } from "~/routes/workspace";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function SceneInspector({ params }: Route.ComponentProps) {
  const { scriptDocument } = useOutletContext<WorkspaceOutletContext>();
  const scene =
    scriptDocument.script.scenes.find((item) => item.id === params.sceneId) ??
    scriptDocument.script.scenes[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>scene</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="id" value={scene.id} />
        <Field label="标题" value={scene.title ?? "-"} />
        <Field label="原小说章节" value={scene.source_chapters.join(", ")} />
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

function getCharacterName(
  scriptDocument: WorkspaceOutletContext["scriptDocument"],
  characterId: string,
) {
  return (
    scriptDocument.script.characters.find(
      (character) => character.id === characterId,
    )?.name ?? characterId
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
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <ul className="mt-2 list-inside list-disc space-y-1">
        {items.length > 0 ? (
          items.map((item) => <li key={item}>{item}</li>)
        ) : (
          <li>-</li>
        )}
      </ul>
    </div>
  );
}

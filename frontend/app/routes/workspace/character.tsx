import type { Route } from "./+types/character";
import { useOutletContext } from "react-router";

import type { WorkspaceOutletContext } from "~/routes/workspace";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function CharacterInspector({ params }: Route.ComponentProps) {
  const { scriptDocument } = useOutletContext<WorkspaceOutletContext>();
  const character =
    scriptDocument.script.characters.find(
      (item) => item.id === params.characterId,
    ) ?? scriptDocument.script.characters[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle>角色信息</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="id" value={character.id} />
        <Field label="角色名" value={character.name} />
        <Field label="角色类型" value={character.role ?? "unknown"} />
        <Field label="描述" value={character.description ?? "-"} />
        <Field
          label="首次出场"
          value={character.first_appearance ?? "-"}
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

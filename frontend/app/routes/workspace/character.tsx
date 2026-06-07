import type { Route } from "./+types/character";
import { Merge } from "lucide-react";
import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router";

import { formatCharacterRole } from "~/lib/script-display";
import type { WorkspaceOutletContext } from "~/routes/workspace";
import type { CharacterRole } from "~/types/script";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";

export default function CharacterInspector({ params }: Route.ComponentProps) {
  const navigate = useNavigate();
  const { mergeScriptCharacters, scriptDocument, updateScriptCharacter } =
    useOutletContext<WorkspaceOutletContext>();
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergeTargetId, setMergeTargetId] = useState("");
  if (!scriptDocument) {
    return <EmptyInspector title="角色信息" />;
  }

  const character =
    scriptDocument.script.characters.find(
      (item) => item.id === params.characterId,
    ) ?? scriptDocument.script.characters[0];

  if (!character) {
    return <EmptyInspector title="角色信息" />;
  }

  const mergeTargetCandidates = scriptDocument.script.characters.filter(
    (item) => item.id !== character.id,
  );
  const selectedMergeTargetId =
    mergeTargetId &&
    mergeTargetCandidates.some((candidate) => candidate.id === mergeTargetId)
      ? mergeTargetId
      : (mergeTargetCandidates[0]?.id ?? "");

  function confirmMerge() {
    if (!selectedMergeTargetId) {
      return;
    }

    mergeScriptCharacters(character.id, selectedMergeTargetId);
    setMergeDialogOpen(false);
    navigate(`/workspace/characters/${selectedMergeTargetId}`);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>角色信息</CardTitle>
          <Dialog
            open={mergeDialogOpen}
            onOpenChange={(open) => {
              setMergeDialogOpen(open);
              if (open) {
                setMergeTargetId(selectedMergeTargetId);
              }
            }}
          >
            <DialogTrigger asChild>
              <Button
                disabled={mergeTargetCandidates.length === 0}
                variant="outline"
              >
                <Merge className="size-4" />
                合并
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>合并角色</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div className="rounded-md border p-3 text-muted-foreground">
                  将 {character.id} · {character.name} 合并到：
                </div>
                <Label className="grid gap-2">
                  <span>目标角色</span>
                  <select
                    className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    value={selectedMergeTargetId}
                    onChange={(event) => setMergeTargetId(event.target.value)}
                  >
                    {mergeTargetCandidates.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.id} · {target.name}
                      </option>
                    ))}
                  </select>
                </Label>
              </div>
              <DialogFooter>
                <Button onClick={confirmMerge} disabled={!selectedMergeTargetId}>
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
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="id" value={character.id} />
        <Field label="角色名" value={character.name} />
        <Field
          label="别名"
          value={
            character.aliases
              ?.map((alias) => `${alias.id} · ${alias.name}`)
              .join(" / ") ?? "-"
          }
        />
        <RoleField
          value={character.role ?? "unknown"}
          onChange={(role) => updateScriptCharacter(character.id, { role })}
        />
        <Field label="描述" value={character.description ?? "-"} />
        <Field
          label="首次出场"
          value={character.first_appearance ?? "-"}
        />
      </CardContent>
    </Card>
  );
}

const CHARACTER_ROLE_OPTIONS: CharacterRole[] = [
  "protagonist",
  "antagonist",
  "supporting",
  "minor",
  "unknown",
];

function RoleField({
  onChange,
  value,
}: {
  onChange: (role: CharacterRole) => void;
  value: CharacterRole;
}) {
  return (
    <Label className="grid gap-2 rounded-md border p-3">
      <span className="text-muted-foreground">角色类型</span>
      <select
        className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        value={value}
        onChange={(event) => onChange(event.target.value as CharacterRole)}
      >
        {CHARACTER_ROLE_OPTIONS.map((role) => (
          <option key={role} value={role}>
            {formatCharacterRole(role)}
          </option>
        ))}
      </select>
    </Label>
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

import { Plus, Save, ScrollText, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import type {
  SceneTimelineDialogue,
  SceneTimelineItem,
  ScriptCharacter,
  ScriptScene,
} from "~/types/script";

const INTERIOR_EXTERIOR_OPTIONS = ["INT", "EXT", "INT/EXT", "UNKNOWN"];
const TRANSITION_OPTIONS = [
  "CUT TO",
  "FADE IN",
  "FADE OUT",
  "DISSOLVE TO",
  "MATCH CUT",
  "SMASH CUT",
  "CUT TO BLACK",
  "NONE",
];

export function ScriptEditorDialog({
  characters,
  defaultSceneOpen = true,
  editableTitle = false,
  onSaveTitle,
  onSaveScenes,
  scenes,
  title,
  triggerLabel,
}: {
  characters: ScriptCharacter[];
  defaultSceneOpen?: boolean;
  editableTitle?: boolean;
  onSaveTitle?: (title: string) => void;
  onSaveScenes: (scenes: ScriptScene[]) => void;
  scenes: ScriptScene[];
  title: string;
  triggerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftScenes, setDraftScenes] = useState<ScriptScene[]>(scenes);
  const [expandedSceneId, setExpandedSceneId] = useState<string | null>(
    defaultSceneOpen ? (scenes[0]?.id ?? null) : null,
  );

  function openEditor(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setDraftTitle(title);
      setDraftScenes(cloneScenes(scenes));
      setExpandedSceneId(defaultSceneOpen ? (scenes[0]?.id ?? null) : null);
    }
  }

  function updateScene(
    sceneId: string,
    updater: (scene: ScriptScene) => ScriptScene,
  ) {
    setDraftScenes((currentScenes) =>
      currentScenes.map((scene) =>
        scene.id === sceneId ? updater(scene) : scene,
      ),
    );
  }

  function save() {
    if (onSaveTitle) {
      onSaveTitle(draftTitle.trim() || title);
    }
    onSaveScenes(draftScenes.map(normalizeScene));
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={openEditor}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <ScrollText className="size-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-7xl">
        <DialogHeader>
          <DialogTitle>{draftTitle}</DialogTitle>
        </DialogHeader>
        <div className="grid max-h-[calc(100dvh-10rem)] min-h-0 gap-4 lg:grid-cols-[minmax(360px,0.85fr)_minmax(520px,1.25fr)]">
          <div className="min-h-0 overflow-auto rounded-md border bg-background p-3">
            <div className="space-y-4">
              {editableTitle ? (
                <TextField
                  label="剧本标题"
                  value={draftTitle}
                  onChange={setDraftTitle}
                />
              ) : null}
              {draftScenes.map((scene) => (
                <SceneEditor
                  characters={characters}
                  key={scene.id}
                  onChange={(updater) => updateScene(scene.id, updater)}
                  onToggle={() =>
                    setExpandedSceneId((currentSceneId) =>
                      currentSceneId === scene.id ? null : scene.id,
                    )
                  }
                  open={expandedSceneId === scene.id}
                  scene={scene}
                />
              ))}
            </div>
          </div>
          <div className="min-h-0 overflow-auto rounded-md border bg-background px-8 py-6">
            <ScriptPreview
              expandedSceneId={expandedSceneId}
              onSelectScene={setExpandedSceneId}
              scenes={draftScenes}
              title={draftTitle}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={save}>
            <Save className="size-4" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ScriptPreview({
  expandedSceneId,
  onSelectScene,
  scenes,
  title,
}: {
  expandedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
  scenes: ScriptScene[];
  title: string;
}) {
  return (
    <article className="mx-auto max-w-3xl font-mono text-sm leading-7">
      {scenes.length > 1 ? (
        <section className="mb-10 flex min-h-64 flex-col items-center justify-center text-center">
          <h1 className="text-lg font-semibold uppercase tracking-normal">
            {title}
          </h1>
        </section>
      ) : null}

      <div className="space-y-10">
        {scenes.length > 0 ? (
          scenes.map((scene) => (
            <section
              key={scene.id}
              className={`space-y-5 rounded-md px-3 py-2 transition-colors ${
                expandedSceneId === scene.id
                  ? "bg-muted/60"
                  : "hover:bg-muted/40"
              }`}
              onClick={() => onSelectScene(scene.id)}
            >
              <h2 className="font-semibold uppercase tracking-normal">
                {scene.heading.interior_exterior ?? "UNKNOWN"}.{" "}
                {scene.heading.location || "未明确地点"} -{" "}
                {scene.heading.time || "未明确时间"}
              </h2>
              {scene.title ? (
                <p className="text-muted-foreground">{scene.title}</p>
              ) : null}
              <PreviewTimeline items={scene.timeline} />
              {scene.transition && scene.transition !== "NONE" ? (
                <p className="text-right font-semibold uppercase tracking-normal">
                  {scene.transition}.
                </p>
              ) : null}
            </section>
          ))
        ) : (
          <div className="text-center text-muted-foreground">暂无剧本内容</div>
        )}
      </div>
    </article>
  );
}

function PreviewTimeline({ items }: { items: SceneTimelineItem[] }) {
  return (
    <div className="space-y-5">
      {items.length > 0 ? (
        items.map((item, index) =>
          item.type === "action" ? (
            <p key={`${item.type}-${index}`} className="whitespace-pre-wrap">
              {item.text || " "}
            </p>
          ) : (
            <div
              key={`${item.type}-${index}`}
              className="mx-auto max-w-md text-center"
            >
              <div className="font-semibold uppercase tracking-normal">
                {item.character || "角色"}
              </div>
              {item.parenthetical ? (
                <div className="text-muted-foreground">
                  ({item.parenthetical})
                </div>
              ) : null}
              <div className="whitespace-pre-wrap text-left">
                {item.line || " "}
              </div>
            </div>
          ),
        )
      ) : (
        <p className="text-muted-foreground">暂无时间线内容</p>
      )}
    </div>
  );
}

function SceneEditor({
  characters,
  onChange,
  onToggle,
  open,
  scene,
}: {
  characters: ScriptCharacter[];
  onChange: (updater: (scene: ScriptScene) => ScriptScene) => void;
  onToggle: () => void;
  open: boolean;
  scene: ScriptScene;
}) {
  return (
    <section className="rounded-md border bg-background">
      <button
        className={`w-full cursor-pointer px-4 py-3 text-left ${
          open ? "border-b" : ""
        }`}
        onClick={onToggle}
        type="button"
      >
        <span className="font-medium">
          {scene.id} · {scene.title ?? "未命名场景"}
        </span>
      </button>
      {open ? <div className="space-y-4 p-4">
        <div className="grid gap-3">
          <SelectField
            label="类型"
            value={scene.heading.interior_exterior ?? "UNKNOWN"}
            options={INTERIOR_EXTERIOR_OPTIONS}
            onChange={(value) =>
              onChange((currentScene) => ({
                ...currentScene,
                heading: {
                  ...currentScene.heading,
                  interior_exterior:
                    value as ScriptScene["heading"]["interior_exterior"],
                },
              }))
            }
          />
          <TextField
            label="地点"
            value={scene.heading.location}
            onChange={(value) =>
              onChange((currentScene) => ({
                ...currentScene,
                heading: { ...currentScene.heading, location: value },
              }))
            }
          />
          <TextField
            label="时间"
            value={scene.heading.time}
            onChange={(value) =>
              onChange((currentScene) => ({
                ...currentScene,
                heading: { ...currentScene.heading, time: value },
              }))
            }
          />
        </div>

        <TextField
          label="标题"
          value={scene.title ?? ""}
          onChange={(value) =>
            onChange((currentScene) => ({
              ...currentScene,
              title: value || undefined,
            }))
          }
        />

        <TextAreaField
          label="概要"
          value={scene.summary ?? ""}
          onChange={(value) =>
            onChange((currentScene) => ({
              ...currentScene,
              summary: value || undefined,
            }))
          }
        />

        <div className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-medium">剧本内容</div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() =>
                  onChange((currentScene) => ({
                    ...currentScene,
                    timeline: [
                      ...currentScene.timeline,
                      { type: "action", text: "" },
                    ],
                  }))
                }
                type="button"
                variant="outline"
              >
                <Plus className="size-4" />
                动作
              </Button>
              <Button
                onClick={() =>
                  onChange((currentScene) => ({
                    ...currentScene,
                    timeline: [
                      ...currentScene.timeline,
                      createDialogueTimelineItem(characters),
                    ],
                  }))
                }
                type="button"
                variant="outline"
              >
                <Plus className="size-4" />
                对白
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            {scene.timeline.map((item, index) => (
              <TimelineItemEditor
                characters={characters}
                item={item}
                key={`${scene.id}-${index}`}
                onChange={(nextItem) =>
                  onChange((currentScene) => ({
                    ...currentScene,
                    timeline: currentScene.timeline.map(
                      (timelineItem, itemIndex) =>
                        itemIndex === index ? nextItem : timelineItem,
                    ),
                  }))
                }
                onDelete={() =>
                  onChange((currentScene) => ({
                    ...currentScene,
                    timeline: currentScene.timeline.filter(
                      (_, itemIndex) => itemIndex !== index,
                    ),
                  }))
                }
              />
            ))}
          </div>
        </div>

        <SelectField
          label="转场"
          value={scene.transition ?? "NONE"}
          options={TRANSITION_OPTIONS}
          onChange={(value) =>
            onChange((currentScene) => ({
              ...currentScene,
              transition: value as ScriptScene["transition"],
            }))
          }
        />
      </div> : null}
    </section>
  );
}

function TimelineItemEditor({
  characters,
  item,
  onChange,
  onDelete,
}: {
  characters: ScriptCharacter[];
  item: SceneTimelineItem;
  onChange: (item: SceneTimelineItem) => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <SelectField
          label="段落"
          value={item.type}
          options={["action", "dialogue"]}
          optionLabels={{ action: "动作", dialogue: "对白" }}
          onChange={(value) =>
            onChange(
              value === "action"
                ? { type: "action", text: getTimelineText(item) }
                : createDialogueTimelineItem(characters, getTimelineText(item)),
            )
          }
        />
        <Button onClick={onDelete} size="icon-sm" type="button" variant="ghost">
          <Trash2 className="size-4" />
        </Button>
      </div>

      {item.type === "action" ? (
        <TextAreaField
          label="动作"
          value={item.text}
          onChange={(value) => onChange({ ...item, text: value })}
        />
      ) : (
        <DialogueEditor
          characters={characters}
          item={item}
          onChange={onChange}
        />
      )}
    </div>
  );
}

function DialogueEditor({
  characters,
  item,
  onChange,
}: {
  characters: ScriptCharacter[];
  item: SceneTimelineDialogue;
  onChange: (item: SceneTimelineDialogue) => void;
}) {
  return (
    <div className="space-y-3">
      <SelectField
        label="角色"
        value={item.character_id ?? item.character}
        options={[
          ...characters.map((character) => character.id),
          item.character_id ? "" : item.character,
        ].filter(Boolean)}
        optionLabels={Object.fromEntries(
          characters.map((character) => [
            character.id,
            `${character.id} · ${character.name}`,
          ]),
        )}
        onChange={(value) => {
          const character = characters.find(
            (candidate) => candidate.id === value,
          );
          onChange({
            ...item,
            character: character?.name ?? value,
            character_id: character?.id,
          });
        }}
      />
      <TextField
        label="括注"
        value={item.parenthetical ?? ""}
        onChange={(value) =>
          onChange({ ...item, parenthetical: value || undefined })
        }
      />
      <TextAreaField
        label="台词"
        value={item.line}
        onChange={(value) => onChange({ ...item, line: value })}
      />
    </div>
  );
}

function TextField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <Label className="grid gap-2">
      <span>{label}</span>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </Label>
  );
}

function TextAreaField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <Label className="grid gap-2">
      <span>{label}</span>
      <Textarea
        className="min-h-24 font-mono"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </Label>
  );
}

function SelectField({
  label,
  onChange,
  optionLabels = {},
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  optionLabels?: Record<string, string>;
  options: string[];
  value: string;
}) {
  return (
    <Label className="grid gap-2">
      <span>{label}</span>
      <select
        className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabels[option] ?? option}
          </option>
        ))}
      </select>
    </Label>
  );
}

function createDialogueTimelineItem(
  characters: ScriptCharacter[],
  line = "",
): SceneTimelineDialogue {
  const character = characters[0];

  return {
    type: "dialogue",
    character: character?.name ?? "角色",
    character_id: character?.id,
    line,
  };
}

function getTimelineText(item: SceneTimelineItem) {
  return item.type === "action" ? item.text : item.line;
}

function normalizeScene(scene: ScriptScene): ScriptScene {
  const timeline: SceneTimelineItem[] =
    scene.timeline.length > 0 ? scene.timeline : [{ type: "action", text: " " }];
  const action = timeline
    .filter((item): item is Extract<SceneTimelineItem, { type: "action" }> =>
      item.type === "action",
    )
    .map((item) => item.text || " ");

  return {
    ...scene,
    action: action.length > 0 ? action : [" "],
    dialogue: timeline
      .filter((item): item is SceneTimelineDialogue => item.type === "dialogue")
      .map(({ type, ...dialogue }) => ({
        ...dialogue,
        character: dialogue.character || "角色",
        line: dialogue.line || " ",
      })),
    heading: {
      ...scene.heading,
      location: scene.heading.location || "未明确地点",
      time: scene.heading.time || "未明确时间",
    },
    timeline: timeline.map((item) =>
      item.type === "action"
        ? { ...item, text: item.text || " " }
        : {
            ...item,
            character: item.character || "角色",
            line: item.line || " ",
          },
    ),
  };
}

function cloneScenes(scenes: ScriptScene[]) {
  return scenes.map((scene) => ({
    ...scene,
    heading: { ...scene.heading },
    action: [...scene.action],
    dialogue: scene.dialogue?.map((item) => ({ ...item })),
    timeline: scene.timeline.map((item) => ({ ...item })),
  }));
}

import { Pencil } from "lucide-react";
import { useState } from "react";
import { useOutletContext } from "react-router";

import { formatChapterRanges } from "~/lib/script-display";
import type { WorkspaceOutletContext } from "~/routes/workspace";
import type { ScriptMetadata } from "~/types/script";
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
import { Input } from "~/components/ui/input";

type EditableMetadataField = "title" | "source_title" | "version" | "genre";

const EDITABLE_FIELD_LABELS: Record<EditableMetadataField, string> = {
  title: "剧本标题",
  source_title: "原小说标题",
  version: "版本",
  genre: "类型",
};

export default function MetadataInspector() {
  const { scriptDocument, updateScriptMetadata } =
    useOutletContext<WorkspaceOutletContext>();
  const [editingField, setEditingField] =
    useState<EditableMetadataField | null>(null);
  const [textDraft, setTextDraft] = useState("");

  if (!scriptDocument) {
    return <EmptyInspector title="元信息" />;
  }

  const metadata = scriptDocument.script.metadata;

  function openTextEditor(field: EditableMetadataField, value: string) {
    setEditingField(field);
    setTextDraft(value);
  }

  function handleUpdateTextField() {
    if (!editingField) {
      return;
    }

    const trimmedValue = textDraft.trim();

    if ((editingField === "title" || editingField === "version") && !trimmedValue) {
      return;
    }

    if (editingField === "genre") {
      updateScriptMetadata({
        genre: parseGenreInput(trimmedValue),
      });
    } else if (editingField === "source_title") {
      updateScriptMetadata({
        source_title: trimmedValue || undefined,
      });
    } else {
      updateScriptMetadata({
        [editingField]: trimmedValue,
      });
    }

    setEditingField(null);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>元信息</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <EditableTextField
          label="剧本标题"
          onEdit={() => openTextEditor("title", metadata.title)}
          value={metadata.title}
        />
        <EditableTextField
          label="原小说标题"
          onEdit={() => openTextEditor("source_title", metadata.source_title ?? "")}
          value={metadata.source_title ?? "-"}
        />
        <ChapterRangeField chapterIndexes={metadata.source_chapters} />
        <div className="flex flex-row items-center gap-3">
          <div className="flex-1 min-w-0 h-full">
            <LanguageField
              language={metadata.language}
              onChange={(language) => updateScriptMetadata({ language })}
            />
          </div>
          <div className="flex-1 min-w-0 h-full">
            <EditableTextField
              label="版本"
              onEdit={() => openTextEditor("version", metadata.version)}
              value={metadata.version}
            />
          </div>
        </div>
        <EditableTextField
          label="类型"
          onEdit={() => openTextEditor("genre", metadata.genre?.join(", ") ?? "")}
          value={metadata.genre?.join("、") ?? "-"}
        />
        <Field label="概要" value={metadata.logline ?? "-"} />
      </CardContent>
      <Dialog
        open={Boolean(editingField)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingField(null);
          }
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>
              修改{editingField ? EDITABLE_FIELD_LABELS[editingField] : ""}
            </DialogTitle>
          </DialogHeader>
          <Input
            onChange={(event) => setTextDraft(event.target.value)}
            placeholder={editingField ? EDITABLE_FIELD_LABELS[editingField] : ""}
            value={textDraft}
          />
          {editingField === "genre" ? (
            <div className="text-muted-foreground">
              多个类型可用逗号分隔，例如：悬疑, 剧情
            </div>
          ) : null}
          <DialogFooter>
            <Button
              disabled={
                (editingField === "title" || editingField === "version") &&
                !textDraft.trim()
              }
              onClick={handleUpdateTextField}
            >
              确定
            </Button>
            <Button onClick={() => setEditingField(null)} variant="secondary">
              取消
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function EditableTextField({
  label,
  onEdit,
  value,
}: {
  label: string;
  onEdit: () => void;
  value: string;
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0 truncate">{value}</div>
        <Button onClick={onEdit} size="sm" variant="outline">
          <Pencil className="size-4" />
          修改
        </Button>
      </div>
    </div>
  );
}

function LanguageField({
  language,
  onChange,
}: {
  language: string;
  onChange: (language: ScriptMetadata["language"]) => void;
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">语言</div>
      <select
        className="mt-2 h-9 rounded-md border border-input bg-background px-3 text-sm"
        onChange={(event) => onChange(event.target.value)}
        value={normalizeLanguage(language)}
      >
        <option value="zh-CN">中文</option>
        <option value="en-US">English</option>
      </select>
    </div>
  );
}

function ChapterRangeField({
  chapterIndexes,
}: {
  chapterIndexes: number[];
}) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">原小说章节</div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="min-w-0 truncate">
          {formatChapterRanges(chapterIndexes)}
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              查看
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden sm:max-w-md">
            <DialogHeader>
              <DialogTitle>原小说章节</DialogTitle>
            </DialogHeader>
            <div className="max-h-[calc(100dvh-9rem)] overflow-auto rounded-md border p-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {chapterIndexes.map((chapterIndex) => (
                  <div
                    className="rounded-md bg-muted px-3 py-2 text-center"
                    key={chapterIndex}
                  >
                    第 {chapterIndex} 章
                  </div>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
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

function normalizeLanguage(language: string) {
  return language === "en-US" ? "en-US" : "zh-CN";
}

function parseGenreInput(value: string) {
  const genres = value
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return genres.length > 0 ? genres : undefined;
}

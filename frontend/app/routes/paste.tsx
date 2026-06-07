import type { Route } from "./+types/paste";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import { LoadingOverlay } from "~/components/loading-overlay";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { splitNovelChapters } from "~/lib/novel/chapter-splitter";
import {
  saveChapterSceneSummaries,
  saveNovelChapters,
  saveNovelSourceTitle,
} from "~/lib/novel/novel-workflow";
import { clearScriptDocument } from "~/lib/script-workflow";
import {
  waitForLoadingOverlayPaint,
  waitForMinimumLoadingTime,
} from "~/lib/ui/loading-timing";

export function meta({}: Route.MetaArgs) {
  return [{ title: "粘贴文本 | Deus Ex Machina" }];
}

export default function PasteDialog() {
  const navigate = useNavigate();
  const [novelText, setNovelText] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleConfirm() {
    setError(null);
    setIsSaving(true);
    const loadingStartedAt = performance.now();

    try {
      await waitForLoadingOverlayPaint();
      const chapters = splitNovelChapters(novelText);

      await saveNovelChapters(chapters);
      await saveChapterSceneSummaries([]);
      await saveNovelSourceTitle(sourceTitle.trim() || null);
      await clearScriptDocument();
      await waitForMinimumLoadingTime(loadingStartedAt);
      navigate("/workspace");
    } catch (error) {
      await waitForMinimumLoadingTime(loadingStartedAt);
      setError(error instanceof Error ? error.message : "章节拆分失败");
      setIsSaving(false);
    }
  }

  return (
    <main className="min-h-dvh bg-muted/30">
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>粘贴文本</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="source-title">原小说标题</FieldLabel>
            <Input
              id="source-title"
              onChange={(event) => setSourceTitle(event.target.value)}
              placeholder="请输入原小说标题"
              value={sourceTitle}
            />
            <FieldDescription>
              这个标题会写入工作区并用于后续生成与导出。
            </FieldDescription>
          </Field>
          <Textarea
            className="min-h-32"
            onChange={(event) => setNovelText(event.target.value)}
            placeholder="粘贴小说正文"
            value={novelText}
          />
          {error ? <p className="text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button
              disabled={!novelText.trim() || isSaving}
              onClick={handleConfirm}
            >
              {isSaving ? "保存中" : "确定"}
            </Button>
            <Button asChild disabled={isSaving} variant="secondary">
              <Link to="/">取消</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {isSaving ? (
        <LoadingOverlay
          description="正在逐行扫描文本并识别章节标题"
          title="正在拆分章节"
        />
      ) : null}
    </main>
  );
}

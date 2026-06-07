import type { Route } from "./+types/upload";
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
import { splitNovelChapters } from "~/lib/novel/chapter-splitter";
import {
  deriveNovelSourceTitleFromFilename,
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
  return [{ title: "加载文件 | Deus Ex Machina" }];
}

export default function UploadDialog() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  async function handleConfirm() {
    if (!selectedFile) {
      return;
    }

    setError(null);
    setIsReading(true);
    const loadingStartedAt = performance.now();

    try {
      await waitForLoadingOverlayPaint();
      const novelText = await selectedFile.text();
      const chapters = splitNovelChapters(novelText);
      const sourceTitle = deriveNovelSourceTitleFromFilename(selectedFile.name);

      await saveNovelChapters(chapters);
      await saveChapterSceneSummaries([]);
      await saveNovelSourceTitle(sourceTitle);
      await clearScriptDocument();
      await waitForMinimumLoadingTime(loadingStartedAt);
      navigate("/workspace");
    } catch (error) {
      await waitForMinimumLoadingTime(loadingStartedAt);
      setError(error instanceof Error ? error.message : "章节拆分失败");
      setIsReading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-muted/30">
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>加载文件</DialogTitle>
          </DialogHeader>

          <Field>
            <FieldLabel htmlFor="novel">小说文件</FieldLabel>
            <Input
              accept=".txt,.md,text/plain,text/markdown"
              id="novel"
              onChange={(event) =>
                setSelectedFile(event.target.files?.item(0) ?? null)
              }
              type="file"
            />
            {/* <FieldDescription>
              选择文本文件后会按章节标题拆分，文件名会自动作为原小说标题。
            </FieldDescription> */}
          </Field>

          {error ? <p className="text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button
              disabled={!selectedFile || isReading}
              onClick={handleConfirm}
            >
              {isReading ? "读取中" : "确定"}
            </Button>
            <Button asChild disabled={isReading} variant="secondary">
              <Link to="/">取消</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {isReading ? (
        <LoadingOverlay
          description="正在读取文件、逐行扫描文本并识别章节标题"
          title="正在拆分章节"
        />
      ) : null}
    </main>
  );
}

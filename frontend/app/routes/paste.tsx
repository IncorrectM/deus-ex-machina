import type { Route } from "./+types/paste";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Textarea } from "~/components/ui/textarea";
import { splitNovelChapters } from "~/lib/novel/chapter-splitter";
import {
  saveChapterSceneSummaries,
  saveNovelChapters,
} from "~/lib/novel/novel-workflow";
import { clearScriptDocument } from "~/lib/script-workflow";

export function meta({}: Route.MetaArgs) {
  return [{ title: "粘贴文本 | Deus Ex Machina" }];
}

export default function PasteDialog() {
  const navigate = useNavigate();
  const [novelText, setNovelText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);

    try {
      const chapters = splitNovelChapters(novelText);

      saveNovelChapters(chapters);
      saveChapterSceneSummaries([]);
      clearScriptDocument();
      navigate("/workspace");
    } catch (error) {
      setError(error instanceof Error ? error.message : "章节拆分失败");
    }
  }

  return (
    <main className="min-h-dvh bg-muted/30">
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>粘贴文本</DialogTitle>
          </DialogHeader>
          <Textarea
            className="min-h-32"
            onChange={(event) => setNovelText(event.target.value)}
            placeholder="粘贴小说正文"
            value={novelText}
          />
          {error ? <p className="text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button
              disabled={!novelText.trim()}
              onClick={handleConfirm}
            >
              确定
            </Button>
            <Button asChild variant="secondary">
              <Link to="/">取消</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

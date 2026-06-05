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
import { saveNovelChapters } from "~/lib/novel/novel-workflow";

export function meta({}: Route.MetaArgs) {
  return [{ title: "粘贴文本 | Deus Ex Machina" }];
}

export default function PasteDialog() {
  const navigate = useNavigate();
  const [novelText, setNovelText] = useState("");

  function handleConfirm() {
    const chapters = splitNovelChapters(novelText);
    saveNovelChapters(chapters);
    navigate("/workspace");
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
          <DialogFooter>
            <Button disabled={!novelText.trim()} onClick={handleConfirm}>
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

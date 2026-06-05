import type { Route } from "./+types/upload";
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
import { 
  Field, 
  FieldDescription,
  FieldLabel,
} from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { splitNovelChapters } from "~/lib/novel/chapter-splitter";
import { saveNovelChapters } from "~/lib/novel/novel-workflow";

export function meta({}: Route.MetaArgs) {
  return [{ title: "加载文件 | Deus Ex Machina" }];
}

export default function UploadDialog() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  async function handleConfirm() {
    if (!selectedFile) {
      return;
    }

    const novelText = await selectedFile.text();
    const chapters = splitNovelChapters(novelText);
    saveNovelChapters(chapters);
    navigate("/workspace");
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
            <FieldDescription>
              选择文本文件后会按章节标题拆分。
            </FieldDescription>
          </Field>

          <DialogFooter>
            <Button disabled={!selectedFile} onClick={handleConfirm}>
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

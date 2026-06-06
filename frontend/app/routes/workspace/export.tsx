import type { Route } from "./+types/export";
import type * as React from "react";
import { Download, FileJson, ScrollText } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  buildExportBaseName,
  downloadJsonFile,
  downloadTextFile,
  formatScriptAsText,
} from "~/lib/script-export";
import { loadScriptDocument } from "~/lib/script-workflow";
import type { ScriptDocument } from "~/types/script";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

export function meta({}: Route.MetaArgs) {
  return [{ title: "导出 | Deus Ex Machina" }];
}

export default function ExportDialog() {
  const [scriptDocument, setScriptDocument] = useState<ScriptDocument | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadExportData() {
      const storedScriptDocument = await loadScriptDocument();

      if (cancelled) {
        return;
      }

      setScriptDocument(storedScriptDocument);
      setIsLoading(false);
    }

    void loadExportData();

    return () => {
      cancelled = true;
    };
  }, []);

  const exportBaseName = scriptDocument
    ? buildExportBaseName(scriptDocument)
    : "script";
  const canExportScript = Boolean(scriptDocument);

  function handleExportScriptJson() {
    if (!scriptDocument) {
      return;
    }

    downloadJsonFile(`${exportBaseName}.script.json`, scriptDocument);
  }

  function handleExportScriptText() {
    if (!scriptDocument) {
      return;
    }

    downloadTextFile(
      `${exportBaseName}.screenplay.txt`,
      formatScriptAsText(scriptDocument),
    );
  }

  return (
    <Dialog open>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>导出</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <ExportAction
            description="导出完整剧本数据，适合备份或交给其他工具继续处理。"
            disabled={!canExportScript || isLoading}
            icon={<FileJson className="size-4" />}
            onClick={handleExportScriptJson}
            title="结构化剧本 JSON"
          />
          <ExportAction
            description="导出接近真实剧本阅读格式的纯文本。"
            disabled={!canExportScript || isLoading}
            icon={<ScrollText className="size-4" />}
            onClick={handleExportScriptText}
            title="剧本文本 TXT"
          />
          {!canExportScript && !isLoading ? (
            <div className="rounded-md border p-3 text-muted-foreground">
              尚未生成剧本结构。请先返回工作台生成后再导出。
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button asChild>
            <Link to="/workspace">完成</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/workspace">取消</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExportAction({
  description,
  disabled,
  icon,
  onClick,
  title,
}: {
  description: string;
  disabled: boolean;
  icon: React.ReactNode;
  onClick: () => void;
  title: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border p-3">
      <div className="min-w-0">
        <div className="font-medium">{title}</div>
        <div className="text-muted-foreground">{description}</div>
      </div>
      <Button disabled={disabled} onClick={onClick} variant="outline">
        {icon}
        <Download className="size-4" />
      </Button>
    </div>
  );
}

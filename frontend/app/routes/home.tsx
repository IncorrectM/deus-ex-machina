import type { Route } from "./+types/home";
import type * as React from "react";
import { FileJson, FileText, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import { importWorkspaceSnapshot } from "~/lib/workspace-transfer";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Deus Ex Machina" },
    { name: "description", content: "Script structure workspace" },
  ];
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  async function handleImportWorkspaceJson(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.item(0);
    event.target.value = "";

    if (!file) {
      return;
    }

    setImportError(null);
    setIsImporting(true);

    try {
      const snapshot = JSON.parse(await file.text()) as unknown;
      await importWorkspaceSnapshot(snapshot);
      navigate("/workspace");
    } catch (error) {
      setImportError(
        error instanceof SyntaxError
          ? "导入失败：请选择合法的 JSON 文件。"
          : error instanceof Error
            ? error.message
            : "导入失败",
      );
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/30 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Deus Ex Machina</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <input
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportWorkspaceJson}
            ref={fileInputRef}
            type="file"
          />
          <Button asChild variant="outline" className="justify-start">
            <Link to="/upload">
              <Upload className="size-4" />
              加载文件
            </Link>
          </Button>
          <Button asChild variant="outline" className="justify-start">
            <Link to="/paste">
              <FileText className="size-4" />
              粘贴文本
            </Link>
          </Button>
          <Button
            className="justify-start"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            variant="outline"
          >
            <FileJson className="size-4" />
            导入工作区 JSON
          </Button>
          {importError ? (
            <div className="rounded-md border border-destructive/40 p-3 text-destructive">
              {importError}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}

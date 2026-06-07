import type { Route } from "./+types/settings";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import {
  DEFAULT_GENERAL_SETTINGS,
  loadGeneralSettings,
  saveGeneralSettings,
} from "~/lib/ai/config";

export function meta({}: Route.MetaArgs) {
  return [{ title: "生成设置 | Deus Ex Machina" }];
}

export default function GeneralSettingDialog() {
  const navigate = useNavigate();
  const [retryCountDraft, setRetryCountDraft] = useState(
    String(DEFAULT_GENERAL_SETTINGS.aiRetryCount),
  );
  const retryCount = Number(retryCountDraft);
  const isValidRetryCount =
    Number.isInteger(retryCount) && retryCount >= 1;

  useEffect(() => {
    setRetryCountDraft(String(loadGeneralSettings().aiRetryCount));
  }, []);

  function closeDialog() {
    navigate("/workspace");
  }

  function handleSave() {
    if (!isValidRetryCount) {
      return;
    }

    saveGeneralSettings({
      aiRetryCount: retryCount,
    });
    closeDialog();
  }

  return (
    <Dialog open onOpenChange={(open) => {
      if (!open) {
        closeDialog();
      }
    }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>生成设置</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="ai-retry-count">AI 重试次数</FieldLabel>
            <Input
              id="ai-retry-count"
              min={1}
              onChange={(event) => setRetryCountDraft(event.target.value)}
              step={1}
              type="number"
              value={retryCountDraft}
            />
            <FieldDescription>
              场景速览、章节记忆和剧本片段生成失败时，最多尝试的次数。
            </FieldDescription>
          </Field>
          {!isValidRetryCount ? (
            <div className="rounded-md border border-destructive/40 p-3 text-destructive">
              重试次数必须是大于等于 1 的整数。
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button disabled={!isValidRetryCount} onClick={handleSave}>
            确定
          </Button>
          <Button asChild variant="secondary">
            <Link to="/workspace">取消</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

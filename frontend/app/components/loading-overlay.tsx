import { CheckCircle2, Circle, LoaderCircle, XCircle } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";

export type LoadingOverlayItem = {
  id: string | number;
  label: string;
  status:
    | "waiting"
    | "summarizing"
    | "updating-memory"
    | "writing-script"
    | "done"
    | "error";
};

export function LoadingOverlay({
  cancelLabel = "取消",
  description,
  error,
  items = [],
  onCancel,
  onRetry,
  retryLabel = "重试",
  title,
}: {
  cancelLabel?: string;
  description?: string;
  error?: string | null;
  items?: LoadingOverlayItem[];
  onCancel?: () => void;
  onRetry?: () => void;
  retryLabel?: string;
  title: string;
}) {
  const isError = Boolean(error);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-background/80 backdrop-blur-sm">
      <Card className="w-[min(30rem,calc(100%-2rem))]">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-3 text-center">
            {isError ? (
              <XCircle className="size-6 text-destructive" />
            ) : (
              <LoaderCircle className="size-6 animate-spin text-primary" />
            )}
            <div className="font-medium">{title}</div>
            {error ? (
              <div className="text-destructive">{error}</div>
            ) : description ? (
              <div className="text-muted-foreground">{description}</div>
            ) : null}
          </div>

          {items.length > 0 ? (
            <div className="max-h-72 space-y-2 overflow-auto rounded-md border bg-background p-2">
              {items.map((item) => (
                <div
                  className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5"
                  key={item.id}
                >
                  <span className="min-w-0 truncate text-left">
                    {item.label}
                  </span>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatLoadingStatusLabel(item.status)}</span>
                    <StatusIcon status={item.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {isError && (onRetry || onCancel) ? (
            <div className="flex justify-end gap-2">
              {onRetry ? <Button onClick={onRetry}>{retryLabel}</Button> : null}
              {onCancel ? (
                <Button onClick={onCancel} variant="secondary">
                  {cancelLabel}
                </Button>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusIcon({ status }: { status: LoadingOverlayItem["status"] }) {
  if (status === "done") {
    return <CheckCircle2 className="size-4 shrink-0 text-primary" />;
  }

  if (status === "error") {
    return <XCircle className="size-4 shrink-0 text-destructive" />;
  }

  if (
    status === "summarizing" ||
    status === "updating-memory" ||
    status === "writing-script"
  ) {
    return <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />;
  }

  return <Circle className="size-4 shrink-0 text-muted-foreground" />;
}

function formatLoadingStatusLabel(status: LoadingOverlayItem["status"]) {
  switch (status) {
    case "waiting":
      return "等待中";
    case "summarizing":
      return "摘要中";
    case "updating-memory":
      return "更新记忆";
    case "writing-script":
      return "总结剧本";
    case "done":
      return "完成";
    case "error":
      return "失败";
  }
}

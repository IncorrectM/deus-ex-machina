import { CheckCircle2, Circle, LoaderCircle, XCircle } from "lucide-react";

import { Card, CardContent } from "~/components/ui/card";

export type LoadingOverlayItem = {
  id: string | number;
  label: string;
  status: "pending" | "loading" | "done" | "error";
};

export function LoadingOverlay({
  description,
  items = [],
  title,
}: {
  description?: string;
  items?: LoadingOverlayItem[];
  title: string;
}) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-background/80 backdrop-blur-sm">
      <Card className="w-[min(30rem,calc(100%-2rem))]">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-3 text-center">
            <LoaderCircle className="size-6 animate-spin text-primary" />
            <div className="font-medium">{title}</div>
            {description ? (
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
                  <StatusIcon status={item.status} />
                </div>
              ))}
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

  if (status === "loading") {
    return <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" />;
  }

  return <Circle className="size-4 shrink-0 text-muted-foreground" />;
}

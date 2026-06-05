import { useOutletContext } from "react-router";

import type { WorkspaceOutletContext } from "~/routes/workspace";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function MetadataInspector() {
  const { scriptDocument } = useOutletContext<WorkspaceOutletContext>();
  const metadata = scriptDocument.script.metadata;

  return (
    <Card>
      <CardHeader>
        <CardTitle>元信息</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Field label="标题" value={metadata.title} />
        <Field label="原小说标题" value={metadata.source_title ?? "-"} />
        <Field label="原小说章节" value={metadata.source_chapters.join(", ")} />
        <Field label="语言" value={metadata.language} />
        <Field label="版本" value={metadata.version} />
        <Field label="类型" value={metadata.genre?.join(", ") ?? "-"} />
        <Field label="概要" value={metadata.logline ?? "-"} />
      </CardContent>
    </Card>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}

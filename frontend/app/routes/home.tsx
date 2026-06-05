import type { Route } from "./+types/home";
import { FileText, Upload } from "lucide-react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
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
  return (
    <main className="grid min-h-dvh place-items-center bg-muted/30 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Deus Ex Machina</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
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
        </CardContent>
      </Card>
    </main>
  );
}

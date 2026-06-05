import type { Route } from "./+types/export";
import { Link } from "react-router";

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
  return (
    <Dialog open>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>导出</DialogTitle>
        </DialogHeader>
        <div className="min-h-32 rounded-md border bg-muted/30" />
        <DialogFooter>
          <Button asChild>
            <Link to="/workspace">确定</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/workspace">取消</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

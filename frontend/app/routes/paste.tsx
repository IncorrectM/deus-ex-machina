import type { Route } from "./+types/paste";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Textarea } from "~/components/ui/textarea";

export function meta({}: Route.MetaArgs) {
  return [{ title: "粘贴文本 | Deus Ex Machina" }];
}

export default function PasteDialog() {
  return (
    <main className="min-h-dvh bg-muted/30">
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>粘贴文本</DialogTitle>
          </DialogHeader>
          <Textarea className="min-h-32" placeholder="文本框" />
          <DialogFooter>
            <Button asChild>
              <Link to="/workspace">确定</Link>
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

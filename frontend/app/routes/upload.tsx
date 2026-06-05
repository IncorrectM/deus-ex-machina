import type { Route } from "./+types/upload";
import { Upload } from "lucide-react";
import { Link } from "react-router";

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

export function meta({}: Route.MetaArgs) {
  return [{ title: "加载文件 | Deus Ex Machina" }];
}

export default function UploadDialog() {
  return (
    <main className="min-h-dvh bg-muted/30">
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>加载文件</DialogTitle>
          </DialogHeader>
          
        <Field>
          <FieldLabel htmlFor="novel">File</FieldLabel>
          <Input id="novel" type="file" />
          <FieldDescription>Select a file to upload.</FieldDescription>
        </Field>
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

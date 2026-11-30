import { Folder } from "lucide-react";
import type { FileKind } from "@/lib/files";
import { cn } from "@/lib/utils";

const KIND_CLASS: Record<FileKind, string> = {
  dir: "bg-primary-soft text-primary-text",
  fig: "bg-spice-sumac/[0.14] text-spice-sumac dark:brightness-[1.6]",
  pdf: "bg-spice-paprika/[0.14] text-spice-paprika dark:brightness-[1.6]",
  img: "bg-spice-cardamom/[0.15] text-spice-cardamom dark:brightness-[1.6]",
  vid: "bg-spice-indigo/[0.14] text-spice-indigo dark:brightness-[1.6]",
  zip: "bg-spice-clay/[0.16] text-spice-clay dark:brightness-[1.6]",
  other: "bg-well text-muted-foreground",
};

/** File types are mono tags on a spice tint (FIG, PDF, PNG…), folders a folder on primary-soft */
export function FileTag({ kind, ext, className }: { kind: FileKind; ext: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-row font-mono text-[10px] font-bold leading-none tracking-[0.02em]",
        KIND_CLASS[kind],
        className
      )}
    >
      {kind === "dir" ? <Folder className="h-4 w-4" /> : ext}
    </span>
  );
}

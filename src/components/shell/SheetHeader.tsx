import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SheetHeaderProps {
  title: ReactNode;
  actions?: ReactNode;
  /** Frosted while content scrolls under it (chat); solid for modules that don't (files) */
  frosted?: boolean;
  className?: string;
}

/**
 * Header across the top of the desktop sheet, absolutely positioned so content can scroll under
 * it; the module's own actions go after the title.
 */
export function SheetHeader({ title, actions, frosted = true, className }: SheetHeaderProps) {
  return (
    <header
      className={cn(
        "absolute inset-x-0 top-0 z-[4] flex h-sheet-header items-center gap-2.5 pl-[22px] pr-3.5",
        frosted ? "surface-frost border-x-0 border-t-0" : "border-b border-hairline bg-surface",
        className
      )}
    >
      {title}
      <span className="flex-1" />
      {actions}
    </header>
  );
}

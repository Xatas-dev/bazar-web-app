import type { ComponentType, Ref } from "react";
import { useHeightVar } from "@/hooks/useHeightVar";
import { cn } from "@/lib/utils";

export interface PhoneTrayModule {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

interface PhoneTrayProps {
  modules: PhoneTrayModule[];
  active: string;
  onSelect: (id: string) => void;
  /** Where the chat renders its composer (shown only while the chat is open) */
  composerRef?: Ref<HTMLDivElement>;
  showComposer?: boolean;
}

/**
 * Phone tray: a frosted strip at the bottom of a space with the composer (in the chat) and the
 * space's modules. Its height is published as `--tray-h` so the content can pad for it.
 */
export function PhoneTray({ modules, active, onSelect, composerRef, showComposer }: PhoneTrayProps) {
  const heightRef = useHeightVar("--tray-h");

  return (
    <div
      ref={heightRef}
      className="surface-frost absolute inset-x-0 bottom-0 z-[5] grid gap-1.5 rounded-t-sheet border-x-0 border-b-0 px-2 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2"
    >
      <div ref={composerRef} className={cn(!showComposer && "hidden")} />
      {modules.length > 0 ? (
        <nav aria-label="Модули спейса" className="grid auto-cols-fr grid-flow-col">
          {modules.map(({ id, label, icon: Icon }) => {
            const isActive = id === active;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "grid min-h-control-touch justify-items-center gap-1 pb-0.5 pt-1 text-label transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-row",
                  isActive ? "text-primary-text" : "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-[52px] place-items-center rounded-capsule transition-colors duration-base",
                    isActive && "bg-primary-soft"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </button>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

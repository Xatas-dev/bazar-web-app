import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModuleRailItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface ModuleRailProps {
  modules: ModuleRailItem[];
  active: string;
  onSelect: (id: string) => void;
  /** Shows the dashed «Добавить» after the modules; leave it out for people who can't add modules */
  onAdd?: () => void;
}

const itemClass =
  "group relative grid w-[66px] justify-items-center gap-[5px] rounded-tile pb-[7px] pt-2 text-center text-label text-muted-foreground transition-colors duration-fast hover:bg-hover hover:text-foreground";
const pillClass = "grid h-8 w-11 place-items-center rounded-capsule transition-colors duration-base";

/**
 * Desktop module rail: a solid shelf flush to the window's right edge. Each module has an icon
 * and a label; the open one sits in a primary capsule. A module the role can't see isn't listed.
 */
export function ModuleRail({ modules, active, onSelect, onAdd }: ModuleRailProps) {
  return (
    <nav
      aria-label="Модули спейса"
      className="surface-shelf flex w-module-rail shrink-0 flex-col items-center gap-1 border-l border-hairline pb-3 pt-3.5"
    >
      {modules.map(({ id, label, icon: Icon }) => {
        const isActive = id === active;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={isActive ? "page" : undefined}
            className={cn(itemClass, isActive && "text-foreground")}
          >
            <span className={cn(pillClass, isActive && "bg-primary text-primary-foreground")}>
              <Icon className="h-[21px] w-[21px]" />
            </span>
            {label}
          </button>
        );
      })}

      {onAdd ? (
        <>
          <span aria-hidden className="my-1.5 h-px w-9 bg-hairline" />
          <button type="button" onClick={onAdd} className={itemClass}>
            <span className={cn(pillClass, "border-[1.5px] border-dashed border-faint-foreground/70")}>
              <Plus className="h-[21px] w-[21px]" />
            </span>
            Добавить
          </button>
        </>
      ) : null}
    </nav>
  );
}

import { ArrowLeft, ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import { cn } from "@/lib/utils";
import { floatButtonClass, floatCapsuleClass } from "./floating";

interface PhoneSpaceHeaderProps {
  spaceId: number;
  name: string;
  avatarUrl?: string | null;
  isLoading?: boolean;
  onBack: () => void;
  /** The pill opens the space sheet */
  onOpenSpace: () => void;
}

/** Floating header of a space on phones: back, and a pill with the space that opens its sheet */
export function PhoneSpaceHeader({ spaceId, name, avatarUrl, isLoading, onBack, onOpenSpace }: PhoneSpaceHeaderProps) {
  return (
    <div className="absolute inset-x-2.5 top-[calc(env(safe-area-inset-top)+8px)] z-[5] flex items-center gap-2">
      <button type="button" onClick={onBack} aria-label="К списку спейсов" className={floatButtonClass}>
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={onOpenSpace}
        aria-haspopup="dialog"
        disabled={isLoading}
        className={cn(
          floatCapsuleClass,
          "flex-1 gap-[9px] pl-[5px] pr-3.5 text-left text-foreground transition-colors duration-fast active:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
        )}
      >
        {isLoading ? (
          <>
            <Skeleton className="h-[34px] w-[34px] shrink-0 rounded-[11px]" />
            <Skeleton className="h-4 w-32" />
          </>
        ) : (
          <>
            <SpaceAvatar
              name={name}
              avatarUrl={avatarUrl}
              seed={spaceId}
              className="h-[34px] w-[34px] shrink-0 rounded-[11px]"
              fallbackClassName="rounded-[11px] text-[12px]"
            />
            <b className="min-w-0 flex-1 truncate text-[14.5px] font-bold leading-[1.15]">{name}</b>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </button>
    </div>
  );
}

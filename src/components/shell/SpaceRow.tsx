import { NavLink } from "react-router-dom";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import { MutedMark } from "@/components/push/MutedMark";
import { cn } from "@/lib/utils";
import type { GetSpaceDto } from "@/types/space";

/**
 * One space on the wall: avatar and name (with a bell-off mark when its notifications are off).
 * The selected row becomes a bright tile.
 * The last-message preview and time are switched off for now; `useLastChatMessage` and its
 * WebSocket sync are kept so they can come back without new plumbing.
 */
export function SpaceRow({ space, muted = false }: { space: GetSpaceDto; muted?: boolean }) {
  return (
    <NavLink
      to={`/spaces/${space.id}`}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-[11px] rounded-tile border border-transparent py-2 pl-2 pr-2.5 text-foreground transition-colors duration-fast",
          isActive ? "border-frost-line bg-active shadow-tile" : "hover:bg-hover"
        )
      }
    >
      <SpaceAvatar
        name={space.name}
        avatarUrl={space.avatarUrl}
        seed={space.id}
        className="h-10 w-10 shrink-0"
        fallbackClassName="text-[14px]"
      />
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className="truncate text-[14.5px] font-[650] leading-5">{space.name}</span>
        {muted ? <MutedMark /> : null}
      </span>
    </NavLink>
  );
}

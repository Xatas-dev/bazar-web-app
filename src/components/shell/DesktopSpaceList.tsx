import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Settings2 } from "lucide-react";
import { BazarLogo } from "@/components/BazarLogo";
import { PersonAvatar } from "@/components/PersonAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSpaces } from "@/hooks/useSpaces";
import { useUser } from "@/hooks/useUser";
import { useMutedSpaceIds } from "@/hooks/usePushPreferences";
import { SpaceListSkeleton } from "@/components/spaces/SpaceListSkeleton";
import { SpaceRow } from "./SpaceRow";
import { useCreateSpaceDialog } from "@/store/createSpaceDialogStore";

/**
 * Desktop space list, straight on the wall (no container): the brand and create, a capsule
 * search, the spaces, and you at the bottom.
 */
export function DesktopSpaceList() {
  const mutedIds = useMutedSpaceIds();
  const { data, isLoading } = useSpaces();
  const { user } = useUser();
  const [search, setSearch] = useState("");
  const openCreateSpace = useCreateSpaceDialog((s) => s.setOpen);

  const spaces = useMemo(() => {
    const all = data?.spaces ?? [];
    const query = search.trim().toLowerCase();
    return query ? all.filter((space) => space.name.toLowerCase().includes(query)) : all;
  }, [data, search]);

  const myName = user?.displayName || user?.username || "Пользователь";

  return (
    <nav aria-label="Спейсы" className="flex w-space-list shrink-0 flex-col gap-3 overflow-hidden pb-3 pl-3.5 pr-3 pt-4">
      <div className="flex items-center gap-[9px] px-1 pt-0.5">
        <BazarLogo className="text-foreground" />
        <b className="flex-1 text-[18px] font-extrabold leading-none tracking-[-0.03em]">Bazar</b>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => openCreateSpace(true)}
              aria-label="Создать спейс"
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-capsule border border-hairline bg-surface text-foreground transition-colors duration-fast hover:bg-active"
            >
              <Plus className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Создать спейс</TooltipContent>
        </Tooltip>
      </div>

      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-[13px] h-4 w-4 text-faint-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Поиск"
          aria-label="Поиск спейса"
          className="h-[38px] rounded-capsule border-transparent bg-well pl-[38px] pointer-coarse:h-[38px]"
        />
      </div>

      {isLoading ? (
        <SpaceListSkeleton />
      ) : (
        <ScrollArea className="-mx-1 min-h-0 flex-1">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-px px-1">
            {spaces.map((space) => (
              <SpaceRow key={space.id} space={space} muted={mutedIds.has(space.id)} />
            ))}
            {search.trim() && spaces.length === 0 ? (
              <p className="px-2.5 py-2 text-meta text-faint-foreground">Спейсы не найдены</p>
            ) : null}
          </div>
        </ScrollArea>
      )}

      <div className="mt-auto flex items-center gap-2.5 px-1.5 pt-2">
        <PersonAvatar
          name={myName}
          avatarUrl={user?.avatarUrl}
          seed={user?.id}
          className="h-8 w-8 text-[11px]"
        />
        <span className="grid min-w-0 flex-1">
          <b className="truncate text-[13px] font-[650] leading-[1.3]">{myName}</b>
          {user?.username ? (
            <small className="truncate text-[11.5px] font-medium leading-[1.3] text-muted-foreground">{user.username}</small>
          ) : null}
        </span>
        <Button variant="ghost" size="icon" asChild>
          <Link to="/profile" aria-label="Мой аккаунт" title="Мой аккаунт">
            <Settings2 className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </nav>
  );
}

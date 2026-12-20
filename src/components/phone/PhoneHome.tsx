import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PersonAvatar } from "@/components/PersonAvatar";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import { useSpaces } from "@/hooks/useSpaces";
import { useUser } from "@/hooks/useUser";
import { useMutedSpaceIds } from "@/hooks/usePushPreferences";
import { PushHomePrompt } from "@/components/push/PushHomePrompt";
import { MutedMark } from "@/components/push/MutedMark";
import { useCreateSpaceDialog } from "@/store/createSpaceDialogStore";
import type { PanelHistoryState } from "@/hooks/usePanel";
import type { GetSpaceDto } from "@/types/space";
import { cn } from "@/lib/utils";
import { floatButtonClass, floatCapsuleClass } from "./floating";

const fromListState: PanelHistoryState = { fromList: true };

/** One space on the phone wall: a 48px avatar and the name, a hairline under the text; a bell-off mark when muted */
function PhoneSpaceRow({ space, muted }: { space: GetSpaceDto; muted: boolean }) {
  return (
    <Link
      to={`/spaces/${space.id}`}
      state={fromListState}
      className="relative flex items-center gap-3 px-[18px] py-[9px] text-foreground transition-colors duration-fast after:absolute after:bottom-0 after:left-[78px] after:right-0 after:h-px after:bg-hairline active:bg-hover focus-visible:bg-hover focus-visible:outline-none"
    >
      <SpaceAvatar
        name={space.name}
        avatarUrl={space.avatarUrl}
        seed={space.id}
        className="h-12 w-12 shrink-0"
        fallbackClassName="text-[16px]"
      />
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <span className="truncate text-[15.5px] font-[650] leading-[1.3]">{space.name}</span>
        {muted ? <MutedMark /> : null}
      </span>
    </Link>
  );
}

function PhoneSpaceListSkeleton() {
  return (
    <div aria-hidden>
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-[18px] py-[9px]">
          <Skeleton className="h-12 w-12 shrink-0 rounded-space" />
          <Skeleton className="h-4 w-40" />
        </div>
      ))}
    </div>
  );
}

/**
 * Phone home: the space list straight on the wall, and a floating bar on top
 * (you → «Мой аккаунт», search, create a space) that the list scrolls under.
 */
export function PhoneHome() {
  const { data, isLoading } = useSpaces();
  const { user } = useUser();
  const openCreateSpace = useCreateSpaceDialog((s) => s.setOpen);
  const mutedIds = useMutedSpaceIds();
  const [search, setSearch] = useState("");

  const all = useMemo(() => data?.spaces ?? [], [data]);
  const spaces = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? all.filter((space) => space.name.toLowerCase().includes(query)) : all;
  }, [all, search]);

  const myName = user?.displayName || user?.username || "Пользователь";
  const isEmpty = !isLoading && all.length === 0;

  return (
    <div className="surface-wall relative h-full overflow-hidden">
      <div className="phone-wall-fade h-full overflow-y-auto overscroll-contain pb-[calc(env(safe-area-inset-bottom)+24px)] pt-[calc(env(safe-area-inset-top)+68px)]">
        {isLoading ? (
          <PhoneSpaceListSkeleton />
        ) : isEmpty ? (
          <div className="grid min-h-full place-items-center px-6">
            <div className="grid justify-items-center gap-2.5 text-center">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
                <Users className="h-[22px] w-[22px]" />
              </span>
              <h1 className="text-heading">Здесь появятся ваши спейсы</h1>
              <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
                Спейс — это место для команды или сообщества: общий чат и файлы.
              </p>
              <Button size="lg" className="mt-2" onClick={() => openCreateSpace(true)}>
                <Plus className="h-4 w-4" />
                Создать спейс
              </Button>
            </div>
          </div>
        ) : (
          <>
            {user && !search.trim() ? <PushHomePrompt userId={user.id} /> : null}
            <nav aria-label="Спейсы">
              {spaces.map((space) => (
                <PhoneSpaceRow key={space.id} space={space} muted={mutedIds.has(space.id)} />
              ))}
              {search.trim() && spaces.length === 0 ? (
                <p className="px-[18px] py-6 text-center text-meta text-faint-foreground">Спейсы не найдены</p>
              ) : null}
            </nav>
          </>
        )}
      </div>

      <div className="absolute inset-x-2.5 top-[calc(env(safe-area-inset-top)+8px)] z-[5] flex items-center gap-2">
        <Link to="/profile" aria-label="Мой аккаунт" className={floatButtonClass}>
          <PersonAvatar name={myName} avatarUrl={user?.avatarUrl} seed={user?.id} className="h-[34px] w-[34px] text-[12px]" />
        </Link>
        <label className={cn(floatCapsuleClass, "flex-1 gap-[9px] px-4 text-muted-foreground")}>
          <Search className="h-4 w-4 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск"
            aria-label="Поиск спейса"
            enterKeyHint="search"
            disabled={isEmpty}
            className="min-w-0 flex-1 bg-transparent text-[16px] leading-none text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-default [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <button type="button" onClick={() => openCreateSpace(true)} aria-label="Создать спейс" className={floatButtonClass}>
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

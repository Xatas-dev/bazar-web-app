import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonAvatar } from "@/components/PersonAvatar";
import { useApproveJoinRequests, useJoinRequests, useRejectJoinRequests } from "@/hooks/useJoinRequests";
import { toast } from "@/hooks/use-toast";
import { formatFileDate } from "@/lib/files";
import type { JoinRequestDto } from "@/types/space";
import { cn } from "@/lib/utils";

const requestAuthorName = (request: JoinRequestDto) =>
  request.user.displayName || request.user.username || "Пользователь";

interface JoinRequestListProps {
  spaceId: number;
  /** Phones: full-bleed rows, the time only, icon buttons instead of «Отклонить» / «Принять» */
  compact?: boolean;
}

/**
 * Pending join requests, one row each: who, when, «Отклонить», «Принять». Loads more as it scrolls.
 * The caller handles the loading, error and empty states (it already has the same query).
 */
export function JoinRequestList({ spaceId, compact = false }: JoinRequestListProps) {
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useJoinRequests(spaceId);
  const approve = useApproveJoinRequests();
  const reject = useRejectJoinRequests();
  // Rows with a request in flight
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());

  const requests = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && void fetchNextPage(), {
      rootMargin: "0px 0px 300px 0px",
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, requests.length]);

  const run = (request: JoinRequestDto, action: "approve" | "reject") => {
    const name = requestAuthorName(request);
    setBusyIds((prev) => new Set(prev).add(request.id));
    const done = () =>
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(request.id);
        return next;
      });
    const mutation = action === "approve" ? approve : reject;
    mutation.mutate(
      { spaceId, requestIds: [request.id] },
      {
        onSuccess: () =>
          toast({
            title: action === "approve" ? "Заявка принята" : "Заявка отклонена",
            description: action === "approve" ? `${name} теперь участник спейса.` : `${name} сможет отправить заявку снова.`,
          }),
        onSettled: done,
      }
    );
  };

  return (
    <div>
      {/* Desktop: wide sheets flow the rows into columns of at least 480px */}
      <ul className={cn(!compact && "grid grid-cols-[repeat(auto-fill,minmax(min(480px,100%),1fr))] gap-x-10")}>
        {requests.map((request) => {
          const name = requestAuthorName(request);
          const busy = busyIds.has(request.id);
          const when = formatFileDate(request.createdAt);
          const meta = compact ? when : [request.user.username, when].filter(Boolean).join(" · ");
          return (
            <li
              key={request.id}
              className={cn(
                "flex items-center border-b border-hairline",
                compact ? "gap-3 px-[18px] py-3" : "gap-3.5 py-3"
              )}
            >
              <PersonAvatar
                name={name}
                avatarUrl={request.user.avatarUrl}
                seed={request.user.userId}
                className={cn("shrink-0", compact ? "h-10 w-10 text-[13px]" : "h-9 w-9 text-[12px]")}
              />
              <span className="grid min-w-0 flex-1">
                <b className={cn("truncate", compact ? "text-[15px] font-semibold leading-5" : "text-[14px] font-[650]")}>{name}</b>
                <span className="truncate text-meta text-muted-foreground">{meta}</span>
              </span>
              {compact ? (
                <>
                  <Button variant="secondary" size="icon" className="shrink-0" disabled={busy} onClick={() => run(request, "reject")} aria-label={`Отклонить заявку: ${name}`}>
                    <X className="h-4 w-4" />
                  </Button>
                  <Button size="icon" className="shrink-0" disabled={busy} onClick={() => run(request, "approve")} aria-label={`Принять заявку: ${name}`}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  </Button>
                </>
              ) : (
                <span className="flex shrink-0 gap-2">
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => run(request, "reject")}>
                    Отклонить
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => run(request, "approve")}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Принять
                  </Button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div ref={sentinelRef} aria-hidden />
      {isFetchingNextPage ? <Loader2 className="mx-auto my-3 h-4 w-4 animate-spin text-muted-foreground" aria-label="Загрузка" /> : null}
    </div>
  );
}

import { Check, Inbox, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useJoinRequests, useSpaceJoinLink } from "@/hooks/useJoinRequests";
import { toast } from "@/hooks/use-toast";
import { notify } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { JoinRequestList } from "./JoinRequestList";

/**
 * The requests themselves with their loading, error and empty states. Shared by the desktop
 * section and the phone screen (`compact`).
 */
export function RequestsContent({ spaceId, compact = false }: { spaceId: number; compact?: boolean }) {
  const { data, isLoading, isError, refetch } = useJoinRequests(spaceId);
  const total = data?.pages[0]?.total ?? 0;

  if (isLoading) {
    return (
      <div className={cn("grid", compact && "px-[18px]")} aria-hidden>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-hairline py-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="grid flex-1 gap-1.5">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="grid justify-items-center gap-3 px-6 py-12 text-center">
        <p className="text-[13.5px] text-muted-foreground">Не удалось загрузить заявки.</p>
        <Button variant="secondary" onClick={() => refetch()}>
          Повторить
        </Button>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="grid justify-items-center gap-2.5 px-6 py-12 text-center">
        <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
          <Inbox className="h-[22px] w-[22px]" />
        </span>
        <h3 className="text-heading">Новых заявок нет</h3>
        <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
          Поделитесь ссылкой-приглашением, чтобы позвать людей.
        </p>
      </div>
    );
  }

  return <JoinRequestList spaceId={spaceId} compact={compact} />;
}

/** Desktop «Заявки»: the count, the invite link to share, and every pending request */
export function SettingsRequests({ spaceId }: { spaceId: number }) {
  const { data } = useJoinRequests(spaceId);
  const { data: link } = useSpaceJoinLink(spaceId);
  const total = data?.pages[0]?.total ?? 0;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!link?.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast({ title: "Ссылка скопирована", description: "Отправьте её тем, кого хотите пригласить." });
    } catch {
      notify.error.generic("Не удалось скопировать ссылку. Попробуйте ещё раз.");
    }
  };

  return (
    <div className="grid content-start gap-[18px] px-8 py-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="flex-1 text-[18px] font-extrabold tracking-[-0.02em]">Заявки{total ? ` · ${total}` : ""}</h2>
        <Button variant="secondary" onClick={handleCopy} disabled={!link?.url}>
          {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
          {copied ? "Скопировано" : "Скопировать ссылку"}
        </Button>
      </div>
      <RequestsContent spaceId={spaceId} />
    </div>
  );
}

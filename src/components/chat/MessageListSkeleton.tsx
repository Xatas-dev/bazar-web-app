import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const MessageBubbleSkeleton = ({ alignRight = false }: { alignRight?: boolean }) => (
  <div className={cn("flex w-full items-end gap-2.5", alignRight ? "flex-row-reverse" : "flex-row")}>
    {!alignRight && <Skeleton className="h-8 w-8 flex-shrink-0 rounded-full" />}
    <Skeleton className={cn("h-14 rounded-bubble", alignRight ? "w-52 rounded-br-tail" : "w-64 rounded-bl-tail")} />
  </div>
)

/** Mirrors MessageList: day capsule, then bubbles with their author avatars */
export const MessageListSkeleton = () => {
  return (
    <div className="relative z-0 -mt-14 min-h-0 flex-1 overflow-hidden pt-14 md:mt-0 md:pt-[calc(var(--sheet-header)+16px)]" aria-hidden>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-2.5 px-3 pb-24 sm:px-6 md:max-w-[var(--thread-width)] md:px-7">
        <Skeleton className="mx-auto mb-1 mt-2 h-[22px] w-20 rounded-capsule" />
        <MessageBubbleSkeleton />
        <MessageBubbleSkeleton alignRight />
        <MessageBubbleSkeleton />
        <MessageBubbleSkeleton alignRight />
        <MessageBubbleSkeleton />
        <MessageBubbleSkeleton />
        <MessageBubbleSkeleton alignRight />
        <MessageBubbleSkeleton />
      </div>
    </div>
  )
}

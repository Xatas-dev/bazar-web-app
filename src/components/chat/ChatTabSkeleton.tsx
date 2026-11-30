import { Skeleton } from "@/components/ui/skeleton"
import { MessageListSkeleton } from "./MessageListSkeleton"

export const ChatTabSkeleton = () => {
  return (
    <div className="relative flex h-full min-h-0 flex-col bg-transparent">
      <MessageListSkeleton />

      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-30 md:bottom-[18px]">
        <div className="mx-auto w-full max-w-4xl px-3 sm:px-6 md:w-[min(calc(var(--thread-width)-56px),calc(100%-48px))] md:max-w-none md:px-0">
          <Skeleton className="h-[52px] w-full rounded-capsule" />
        </div>
      </div>
    </div>
  )
}

import { Skeleton } from "@/components/ui/skeleton"

/** Mirrors SpaceRow: squircle avatar and name */
const SpaceRowSkeleton = () => (
  <div className="flex items-center gap-[11px] py-2 pl-2 pr-2.5">
    <Skeleton className="h-10 w-10 shrink-0 rounded-space" />
    <Skeleton className="h-3.5 w-32" />
  </div>
)

export const SpaceListSkeleton = () => {
  return (
    <div className="grid min-h-0 flex-1 content-start gap-px" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <SpaceRowSkeleton key={i} />
      ))}
    </div>
  )
}

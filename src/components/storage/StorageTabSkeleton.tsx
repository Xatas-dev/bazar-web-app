import { Skeleton } from "@/components/ui/skeleton"

const ROW_GRID = "grid grid-cols-[40px_minmax(0,1fr)_44px] gap-3 md:grid-cols-[40px_minmax(0,1fr)_160px_140px_100px_36px] md:gap-3.5"

/** Mirrors StorageTab: path + actions, the column header, then file rows */
export const StorageTabSkeleton = () => (
  <div className="mx-auto flex h-full w-full max-w-[1360px] flex-col" aria-hidden>
    <div className="flex items-center gap-3 px-3 py-3.5 md:px-6">
      <Skeleton className="h-4 w-28" />
      <span className="flex-1" />
      <Skeleton className="h-control w-32 max-md:hidden" />
      <Skeleton className="h-control w-28" />
    </div>
    <div className="ml-3 md:ml-6">
      <div className={`${ROW_GRID} h-9 items-center border-b border-hairline pr-6 max-md:hidden`}>
        <span />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-12" />
      </div>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className={`${ROW_GRID} h-14 items-center border-b border-hairline pr-3 md:pr-6`}>
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-3.5 w-48 max-w-full" />
          <div className="flex items-center gap-2 max-md:hidden">
            <Skeleton className="h-[22px] w-[22px] rounded-full" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-3 w-20 max-md:hidden" />
          <Skeleton className="h-3 w-12 max-md:hidden" />
        </div>
      ))}
    </div>
  </div>
)

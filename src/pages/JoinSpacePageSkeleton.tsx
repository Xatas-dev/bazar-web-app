import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the invite card: avatar, space name, the button */
export default function JoinSpacePageSkeleton() {
  return (
    <div className="grid w-full justify-items-center gap-3.5" aria-busy="true" aria-label="Загрузка приглашения">
      <Skeleton className="h-[84px] w-[84px] rounded-space" />
      <Skeleton className="h-[30px] w-52" />
      <Skeleton className="mt-1.5 h-control-touch w-full" />
    </div>
  );
}

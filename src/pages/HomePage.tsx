import { MessagesSquare, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import { useSpaces } from "@/hooks/useSpaces";
import { PhoneHome } from "@/components/phone/PhoneHome";
import { useCreateSpaceDialog } from "@/store/createSpaceDialogStore";

export default function HomePage() {
  const isDesktop = useMediaQuery(BREAKPOINTS.md);

  // Phones: the space list itself is the home screen
  if (!isDesktop) {
    return <PhoneHome />;
  }

  return <DesktopHome />;
}

/**
 * Desktop `/spaces` with no space open (the sheet next to the space list).
 * No spaces yet: «Первый запуск». Otherwise: a nudge to pick one on the left.
 */
function DesktopHome() {
  const { data, isLoading } = useSpaces();
  const openCreateSpace = useCreateSpaceDialog((s) => s.setOpen);
  const hasSpaces = (data?.spaces?.length ?? 0) > 0;

  if (isLoading) {
    return (
      <div className="grid h-full place-items-center p-6" aria-hidden>
        <div className="grid justify-items-center gap-2.5">
          <Skeleton className="h-[52px] w-[52px] rounded-[18px]" />
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
      </div>
    );
  }

  const Icon = hasSpaces ? MessagesSquare : Users;

  return (
    <div className="grid h-full place-items-center overflow-y-auto p-6">
      <div className="grid max-w-[560px] justify-items-center gap-[22px] text-center">
        <div className="grid justify-items-center gap-2.5 px-6 py-8">
          <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
            <Icon className="h-[22px] w-[22px]" />
          </span>
          <h1 className="text-heading">{hasSpaces ? "Выберите спейс" : "Здесь появятся ваши спейсы"}</h1>
          <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
            {hasSpaces
              ? "Откройте спейс в списке слева или создайте новый."
              : "Спейс — это место для команды или сообщества: общий чат и файлы."}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => openCreateSpace(true)}>
            <Plus className="h-4 w-4" />
            Создать спейс
          </Button>
        </div>
      </div>
    </div>
  );
}

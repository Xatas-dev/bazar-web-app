import type { ComponentType } from "react";
import { Bell, Share, SquarePlus } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const STEPS: { text: string; icon: ComponentType<{ className?: string }> }[] = [
  { text: "Нажмите «Поделиться» внизу Safari", icon: Share },
  { text: "Выберите «На экран „Домой“»", icon: SquarePlus },
  { text: "Откройте Bazar с экрана «Домой» и включите уведомления", icon: Bell },
];

/**
 * «Добавьте Bazar на экран «Домой»» (canvas: Phone · Уведомления · как добавить на iPhone).
 * iPhone and iPad only send push to the Home Screen app, so this replaces the button there.
 */
export function PushInstallSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showClose={false}
        className="mx-auto grid max-h-[90dvh] max-w-lg gap-3.5 overflow-y-auto rounded-t-sheet border-x-0 border-b-0 px-4 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-2.5 sm:mb-6 sm:rounded-sheet sm:border-x sm:border-b"
      >
        <span aria-hidden className="mx-auto h-[5px] w-[38px] rounded-capsule bg-faint-foreground/50" />

        <SheetTitle className="text-title">Добавьте Bazar на экран «Домой»</SheetTitle>
        <SheetDescription className="text-[13.5px] leading-[19px] text-muted-foreground">
          Так он станет приложением, и iPhone сможет присылать уведомления. Нужна iOS 16.4 или новее.
        </SheetDescription>

        <ol className="grid gap-0.5" aria-label="Как добавить Bazar на экран «Домой»">
          {STEPS.map(({ text, icon: Icon }, index) => (
            <li key={text} className="flex min-h-14 items-center gap-3.5 border-b border-hairline">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-bold leading-none text-primary-text">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 text-[15px] leading-5">{text}</span>
              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            </li>
          ))}
        </ol>

        <Button size="lg" onClick={() => onOpenChange(false)}>
          Понятно
        </Button>
      </SheetContent>
    </Sheet>
  );
}

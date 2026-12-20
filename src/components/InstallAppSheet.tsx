import { useEffect, type ComponentType, type ReactNode } from "react";
import { Bell, Download, Maximize2, Share, SquarePlus, Zap } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import {
  getInstallPlatform,
  promptInstall,
  rememberInstallDismissed,
  usePwaInstallStore,
  wasInstallDismissedRecently,
} from "@/lib/pwaInstall";
import { usePushPromptStore } from "@/lib/push-prompt";

/** Delay before suggesting the install, so it never greets the user on first paint */
const AUTO_OPEN_DELAY_MS = 4000;
let autoOpenedThisSession = false;

function Benefit({ icon: Icon, children }: { icon: ComponentType<{ className?: string }>; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-row bg-primary-soft text-primary-text">
        <Icon className="h-4 w-4" />
      </span>
      {children}
    </li>
  );
}

function IosStep({ index, children }: { index: number; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-well font-mono text-xs font-semibold">
        {index}
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

const inlineIconClass = "mx-1 inline h-4 w-4 -translate-y-px align-middle text-primary-text";

/**
 * "Установить Bazar" bottom sheet (phones only).
 * Android/Chromium: real install button. iOS: Share → «На экран „Домой"» instructions.
 */
export function InstallAppSheet() {
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const { deferredPrompt, isStandalone, isIos, sheetOpen, setSheetOpen } = usePwaInstallStore();
  const platform = getInstallPlatform({ deferredPrompt, isStandalone, isIos });

  // Suggest once per session on phones, unless dismissed recently or already installed
  useEffect(() => {
    if (isDesktop || platform === "unsupported" || autoOpenedThisSession || wasInstallDismissedRecently()) return;
    const timer = window.setTimeout(() => {
      // One ask at a time: the notifications popup after sign-in goes first
      if (usePushPromptStore.getState().loginOpen) return;
      autoOpenedThisSession = true;
      setSheetOpen(true);
    }, AUTO_OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [isDesktop, platform, setSheetOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open) rememberInstallDismissed();
    setSheetOpen(open);
  };

  const handleInstall = async () => {
    const accepted = await promptInstall();
    if (!accepted) rememberInstallDismissed();
    setSheetOpen(false);
  };

  if (platform === "unsupported") return null;

  return (
    <Sheet open={sheetOpen} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto flex max-h-[90dvh] max-w-lg flex-col gap-5 overflow-y-auto rounded-t-sheet px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 sm:mb-6 sm:rounded-sheet"
      >
        <div className="mx-auto h-[5px] w-[38px] shrink-0 rounded-full bg-faint-foreground/50" aria-hidden />

        <div className="flex items-center gap-4">
          <img
            src="/icons/icon-192.png"
            alt=""
            className="h-16 w-16 shrink-0 rounded-space border border-hairline"
          />
          <div className="min-w-0 space-y-1">
            <SheetTitle className="text-xl">Установите Bazar Space</SheetTitle>
            <SheetDescription>Приложение на экране «Домой» — без адресной строки и магазина приложений.</SheetDescription>
          </div>
        </div>

        <ul className="space-y-2.5">
          <Benefit icon={Zap}>Запуск в одно касание</Benefit>
          <Benefit icon={Maximize2}>Полноэкранный режим, как у обычного приложения</Benefit>
          <Benefit icon={Bell}>Уведомления о новых сообщениях</Benefit>
        </ul>

        {platform === "prompt" ? (
          <div className="flex flex-col gap-2">
            <Button size="lg" onClick={handleInstall}>
              <Download className="h-4 w-4" />
              Установить
            </Button>
            <Button variant="ghost" size="lg" onClick={() => handleOpenChange(false)}>
              Не сейчас
            </Button>
          </div>
        ) : (
          <>
            <ol className="space-y-3 rounded-float bg-well p-4" aria-label="Как установить на iPhone">
              <IosStep index={1}>
                Нажмите
                <Share className={inlineIconClass} aria-label="«Поделиться»" />
                «Поделиться» в панели Safari
              </IosStep>
              <IosStep index={2}>
                Выберите
                <SquarePlus className={inlineIconClass} aria-hidden />
                «На экран „Домой“»
              </IosStep>
              <IosStep index={3}>Нажмите «Добавить» в правом верхнем углу</IosStep>
            </ol>
            <Button variant="secondary" size="lg" onClick={() => handleOpenChange(false)}>
              Понятно
            </Button>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

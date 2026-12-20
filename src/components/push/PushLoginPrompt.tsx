import { useEffect } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEnablePush } from "@/hooks/useEnablePush";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import { useUser } from "@/hooks/useUser";
import { usePushPromptStore } from "@/lib/push-prompt";
import { prefetchVapidKey, usePushStore } from "@/services/pushService";

const TITLE = "Включить уведомления?";
const TEXT = "Пришлём уведомление о сообщениях и файлах в ваших спейсах, даже когда Bazar закрыт.";
const HINT = "Браузер спросит разрешение. Передумать можно в «Мой аккаунт».";

function BellTile() {
  return (
    <span className="grid h-12 w-12 place-items-center rounded-tile bg-primary-soft text-primary-text">
      <Bell className="h-5 w-5" />
    </span>
  );
}

/**
 * Asks once right after sign-in whether to turn notifications on, if they're off on this
 * device and the user hasn't said «Не сейчас» in the last two weeks. «Включить» is the click
 * that lets the browser show its own permission prompt. Desktop only: on phones the ask is the
 * «Не пропускайте новое» card above the space list (canvas: Phone · просьба на главной).
 */
export function PushLoginPrompt() {
  const { user } = useUser();
  const status = usePushStore((s) => s.status);
  const busy = usePushStore((s) => s.busy);
  const open = usePushPromptStore((s) => s.loginOpen);
  const setOpen = usePushPromptStore((s) => s.setLoginOpen);
  const snooze = usePushPromptStore((s) => s.snooze);
  const signedInNow = usePushPromptStore((s) => s.signedInNow);
  const consumeSignedIn = usePushPromptStore((s) => s.consumeSignedIn);
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const enable = useEnablePush();

  // Decide once the device state is known; the sign-in mark is used up either way
  useEffect(() => {
    if (!signedInNow || status === "loading" || !user) return;
    consumeSignedIn();
    if (!isDesktop || status !== "off" || usePushPromptStore.getState().snoozed) return;
    prefetchVapidKey();
    setOpen(true);
  }, [signedInNow, status, user, isDesktop, consumeSignedIn, setOpen]);

  const dismiss = () => {
    snooze();
    setOpen(false);
  };

  const handleEnable = async () => {
    if (!user) return;
    const result = await enable(user.id);
    // Closed the browser prompt or refused: don't ask again from here for a while
    if (result !== "on") snooze();
    setOpen(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) dismiss();
  };

  const actions = (
    <>
      <Button type="button" variant="secondary" onClick={dismiss}>
        Не сейчас
      </Button>
      <Button type="button" disabled={busy} onClick={() => void handleEnable()} autoFocus>
        <Bell className="h-4 w-4" />
        Включить
      </Button>
    </>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[420px]">
          <BellTile />
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="text-[20px] font-extrabold leading-[26px] tracking-[-0.02em]">{TITLE}</DialogTitle>
            <DialogDescription>{TEXT}</DialogDescription>
          </DialogHeader>
          <p className="text-meta text-muted-foreground">{HINT}</p>
          <DialogFooter className="gap-2 sm:space-x-0">{actions}</DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return null;
}

import { useEffect } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEnablePush } from "@/hooks/useEnablePush";
import { usePushPromptStore } from "@/lib/push-prompt";
import { prefetchVapidKey, refreshPushStatus, usePushStore } from "@/services/pushService";

/**
 * «Не пропускайте новое» at the top of the phone space list (canvas: Phone · Уведомления ·
 * просьба на главной). Only while push is off on this device and not snoozed (one snooze with
 * the sign-in popup, `lib/push-prompt`); it asks for permission only when «Включить» is pressed.
 */
export function PushHomePrompt({ userId }: { userId: string }) {
  const status = usePushStore((s) => s.status);
  const busy = usePushStore((s) => s.busy);
  const enable = useEnablePush();
  const snoozed = usePushPromptStore((s) => s.snoozed);
  const loginOpen = usePushPromptStore((s) => s.loginOpen);
  const snooze = usePushPromptStore((s) => s.snooze);
  // Snoozed (here or in the sign-in popup), or the popup is asking right now
  const hidden = snoozed || loginOpen;

  useEffect(() => {
    void refreshPushStatus();
  }, []);

  // So «Включить» can subscribe without a network wait (iOS needs the gesture)
  useEffect(() => {
    if (status === "off" && !hidden) prefetchVapidKey();
  }, [status, hidden]);

  if (hidden || status !== "off") return null;

  return (
    <section
      aria-labelledby="push-prompt-title"
      className="mx-3 mb-2.5 grid gap-3 rounded-float border border-hairline bg-surface p-3.5"
    >
      <span className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-tile bg-primary-soft text-primary-text">
          <Bell className="h-4 w-4" />
        </span>
        <span className="grid gap-[3px]">
          <b id="push-prompt-title" className="text-[15px] font-bold leading-5">
            Не пропускайте новое
          </b>
          <span className="text-[13px] leading-[18px] text-muted-foreground">
            Пришлём уведомление о сообщениях и файлах в ваших спейсах, даже когда приложение закрыто.
          </span>
        </span>
      </span>
      <span className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={snooze}
        >
          Не сейчас
        </Button>
        <Button type="button" disabled={busy} onClick={() => void enable(userId)}>
          <Bell className="h-4 w-4" />
          Включить
        </Button>
      </span>
    </section>
  );
}

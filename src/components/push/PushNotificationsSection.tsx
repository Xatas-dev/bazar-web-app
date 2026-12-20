import { useEffect, useId, useState, type ComponentType, type ReactNode } from "react";
import { Bell, BellOff, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PushInstallSheet } from "@/components/push/PushInstallSheet";
import { useEnablePush } from "@/hooks/useEnablePush";
import { usePwaInstallStore } from "@/lib/pwaInstall";
import { cn } from "@/lib/utils";
import { disablePush, prefetchVapidKey, refreshPushStatus, usePushStore } from "@/services/pushService";

type Layout = "desktop" | "phone";

/** One state of this device: an icon tile, a title and a line, then the control */
function DeviceCard({
  layout,
  icon: Icon,
  active,
  title,
  text,
  htmlFor,
  end,
  action,
}: {
  layout: Layout;
  icon: ComponentType<{ className?: string }>;
  /** Petrol tile (on) instead of a quiet one */
  active?: boolean;
  title: string;
  text: string;
  /** Make the whole card the switch's label */
  htmlFor?: string;
  end?: ReactNode;
  action?: ReactNode;
}) {
  const phone = layout === "phone";
  const head = (
    // A card with nothing to press (blocked, old iOS) reads top-down like a note
    <span className={cn("flex gap-3.5", !end && !action ? "items-start" : "items-center")}>
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-tile",
          active ? "bg-primary-soft text-primary-text" : "bg-well text-muted-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <b className={cn("font-bold", phone ? "text-[15px] leading-5" : "text-[14px] leading-[19px]")}>{title}</b>
        <span className="text-meta text-muted-foreground">{text}</span>
      </span>
      {end}
    </span>
  );
  const cardClass = cn("grid gap-3 rounded-float bg-shelf", phone ? "p-3.5" : "p-4");

  if (htmlFor) {
    return (
      <label htmlFor={htmlFor} className={cn(cardClass, "cursor-pointer")}>
        {head}
      </label>
    );
  }
  return (
    <div className={cardClass}>
      {head}
      {action ? <span className={cn("flex", phone && "grid")}>{action}</span> : null}
    </div>
  );
}

/**
 * «Уведомления» in «Мой аккаунт» (canvas: Desktop/Phone · Мой аккаунт, push on/off/blocked/ios).
 * One card for this device: on and off are the same switch (turning it on is the click that
 * lets the browser ask for permission). Per-space levels live in the space menu / space sheet.
 */
export function PushNotificationsSection({ userId, layout }: { userId: string; layout: Layout }) {
  const phone = layout === "phone";
  const status = usePushStore((s) => s.status);
  const busy = usePushStore((s) => s.busy);
  const isIos = usePwaInstallStore((s) => s.isIos);
  const enable = useEnablePush();
  const [installOpen, setInstallOpen] = useState(false);
  const switchId = useId();

  // Permission may change in system settings while the app is in the background
  useEffect(() => {
    void refreshPushStatus();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshPushStatus();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    if (status === "off") prefetchVapidKey();
  }, [status]);

  const blockedText = isIos
    ? "Разрешите уведомления для Bazar в Настройках iPhone, раздел «Уведомления», и вернитесь сюда."
    : phone
      ? "Разрешите уведомления для Bazar в настройках браузера и вернитесь сюда."
      : "Нажмите на значок замка в адресной строке, разрешите уведомления для Bazar и обновите страницу.";

  let card: ReactNode;
  switch (status) {
    case "loading":
      card = <Skeleton className={cn("h-[72px] rounded-float", phone && "h-[70px]")} aria-hidden />;
      break;
    case "on":
      card = (
        <DeviceCard
          layout={layout}
          icon={Bell}
          active
          title="На этом устройстве"
          text="Приходят, даже когда приложение закрыто"
          htmlFor={switchId}
          end={
            <Switch
              id={switchId}
              checked
              disabled={busy}
              onCheckedChange={(on) => {
                if (!on) void disablePush();
              }}
              aria-label="Уведомления на этом устройстве"
            />
          }
        />
      );
      break;
    case "off":
      card = (
        <DeviceCard
          layout={layout}
          icon={BellOff}
          title="На этом устройстве"
          text="Выключены. Браузер один раз спросит разрешение"
          htmlFor={switchId}
          end={
            <Switch
              id={switchId}
              checked={false}
              disabled={busy}
              onCheckedChange={(on) => {
                // Same click: the browser shows its permission prompt only on a user gesture
                if (on) void enable(userId);
              }}
              aria-label="Уведомления на этом устройстве"
            />
          }
        />
      );
      break;
    case "denied":
      card = <DeviceCard layout={layout} icon={BellOff} title="Браузер запретил уведомления" text={blockedText} />;
      break;
    case "ios-install":
      card = (
        <DeviceCard
          layout={layout}
          icon={SquarePlus}
          title="Добавьте Bazar на экран «Домой»"
          text="На iPhone уведомления приходят только в приложении с экрана «Домой»"
          action={
            <Button type="button" variant="secondary" size={phone ? "lg" : "default"} onClick={() => setInstallOpen(true)}>
              Как добавить
            </Button>
          }
        />
      );
      break;
    case "ios-outdated":
      card = (
        <DeviceCard
          layout={layout}
          icon={BellOff}
          title="Нужна iOS 16.4 или новее"
          text="На iPhone и iPad уведомления работают с iOS 16.4. Обновите систему, чтобы их получать."
        />
      );
      break;
    case "unsupported":
      card = (
        <DeviceCard
          layout={layout}
          icon={BellOff}
          title="Браузер не поддерживает уведомления"
          text="Откройте Bazar в другом браузере, чтобы получать их на этом устройстве."
        />
      );
      break;
  }

  return (
    <section className={cn("grid", phone ? "gap-2.5" : "gap-3")} aria-labelledby="account-push-title">
      <b id="account-push-title" className={cn("font-bold", phone ? "text-[13px]" : "text-[15px]")}>
        Уведомления
      </b>
      {card}
      {status === "ios-install" ? <PushInstallSheet open={installOpen} onOpenChange={setInstallOpen} /> : null}
    </section>
  );
}

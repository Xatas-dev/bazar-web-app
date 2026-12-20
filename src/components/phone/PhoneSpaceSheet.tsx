import type { ComponentType, ReactNode } from "react";
import { Bell, BellOff, ChevronRight, Inbox, Link2, LogOut, Settings2, Shield, Users } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import { SwitchIndicator } from "@/components/ui/switch";
import { useSpaceJoinLink } from "@/hooks/useJoinRequests";
import { toast } from "@/hooks/use-toast";
import { notify } from "@/lib/notifications";
import type { SettingsTab } from "@/hooks/usePanel";
import { cn } from "@/lib/utils";

interface PhoneSpaceSheetProps {
  open: boolean;
  onClose: () => void;
  spaceId: number;
  name: string;
  avatarUrl?: string | null;
  /** «12 участников · вы создатель» */
  subtitle?: string;
  rolesCount?: number;
  pendingRequests?: number;
  canInvite: boolean;
  canReadRoles: boolean;
  canManageSpace: boolean;
  canLeave: boolean;
  /** This space's notifications for you; undefined while unknown (the row is left out) */
  notificationsOn?: boolean;
  onToggleNotifications: (on: boolean) => void;
  onOpenSettings: (tab: SettingsTab) => void;
  onLeave: () => void;
}

function QuickAction({ icon: Icon, label, onClick, disabled }: { icon: ComponentType<{ className?: string }>; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="grid justify-items-center gap-[7px] rounded-row text-[11.5px] font-semibold leading-[1.2] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text disabled:opacity-50"
    >
      <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] border border-hairline bg-well text-primary-text transition-colors duration-fast active:bg-hover">
        <Icon className="h-[21px] w-[21px]" />
      </span>
      {label}
    </button>
  );
}

function SheetRow({ icon: Icon, children, end, onClick, danger }: { icon: ComponentType<{ className?: string }>; children: ReactNode; end?: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-control-touch items-center gap-3 border-b border-hairline px-0.5 text-left text-[14.5px] font-semibold leading-none transition-colors duration-fast active:bg-hover focus-visible:bg-hover focus-visible:outline-none",
        danger ? "text-destructive" : "text-foreground"
      )}
    >
      <Icon className={cn("h-4 w-4 shrink-0", danger ? "text-destructive" : "text-muted-foreground")} />
      {children}
      <span className="ml-auto flex items-center gap-2 font-mono text-[12px] font-medium leading-none text-muted-foreground">
        {end}
        {danger ? null : <ChevronRight className="h-4 w-4" />}
      </span>
    </button>
  );
}

/**
 * Phone space sheet (opened from the space pill): the space, quick actions (people, invite link),
 * this space's notifications and the admin rows. Rows a role can't use are left out, not greyed.
 */
export function PhoneSpaceSheet({
  open,
  onClose,
  spaceId,
  name,
  avatarUrl,
  subtitle,
  rolesCount,
  pendingRequests = 0,
  canInvite,
  canReadRoles,
  canManageSpace,
  canLeave,
  notificationsOn,
  onToggleNotifications,
  onOpenSettings,
  onLeave,
}: PhoneSpaceSheetProps) {
  const { data: joinLink, isLoading: isLinkLoading } = useSpaceJoinLink(spaceId, canInvite && open);

  const handleCopyLink = async () => {
    if (!joinLink?.url) return;
    try {
      await navigator.clipboard.writeText(joinLink.url);
      toast({ title: "Ссылка скопирована", description: "Отправьте её тем, кого хотите пригласить." });
    } catch {
      notify.error.generic("Не удалось скопировать ссылку. Попробуйте ещё раз.");
    }
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="bottom"
        showClose={false}
        className="grid gap-3.5 rounded-t-sheet border-x-0 border-b-0 px-4 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-2.5"
      >
        <span aria-hidden className="mx-auto h-[5px] w-[38px] rounded-[3px] bg-faint-foreground/50" />

        <div className="flex items-center gap-3">
          <SpaceAvatar name={name} avatarUrl={avatarUrl} seed={spaceId} className="h-[52px] w-[52px] shrink-0" fallbackClassName="text-[17px]" />
          <span className="grid min-w-0">
            <SheetTitle className="truncate text-[19px] font-extrabold leading-[1.15] tracking-[-0.02em]">{name}</SheetTitle>
            {subtitle ? (
              <SheetDescription className="truncate text-meta text-muted-foreground">{subtitle}</SheetDescription>
            ) : null}
          </span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(64px,1fr))] gap-2">
          <QuickAction icon={Users} label="Участники" onClick={() => onOpenSettings("members")} />
          {canInvite ? (
            <QuickAction icon={Link2} label="Ссылка" onClick={handleCopyLink} disabled={isLinkLoading || !joinLink?.url} />
          ) : null}
        </div>

        <div className="grid border-t border-hairline">
          {notificationsOn !== undefined ? (
            <button
              type="button"
              role="switch"
              aria-checked={notificationsOn}
              onClick={() => onToggleNotifications(!notificationsOn)}
              className="flex min-h-control-touch items-center gap-3 border-b border-hairline px-0.5 text-left text-[14.5px] font-semibold leading-none text-foreground transition-colors duration-fast active:bg-hover focus-visible:bg-hover focus-visible:outline-none"
            >
              {notificationsOn ? (
                <Bell className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : (
                <BellOff className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              Уведомления
              <SwitchIndicator checked={notificationsOn} className="ml-auto" />
            </button>
          ) : null}
          {canInvite ? (
            <SheetRow
              icon={Inbox}
              onClick={() => onOpenSettings("requests")}
              end={
                pendingRequests > 0 ? (
                  <span
                    className="inline-grid h-5 min-w-5 place-items-center rounded-capsule bg-signal px-1.5 text-[11px] font-semibold tabular-nums text-signal-foreground"
                    aria-label={`${pendingRequests} новых`}
                  >
                    {pendingRequests > 99 ? "99+" : pendingRequests}
                  </span>
                ) : null
              }
            >
              Заявки
            </SheetRow>
          ) : null}
          {canReadRoles ? (
            <SheetRow icon={Shield} onClick={() => onOpenSettings("roles")} end={rolesCount}>
              Роли
            </SheetRow>
          ) : null}
          {canManageSpace ? (
            <SheetRow icon={Settings2} onClick={() => onOpenSettings("overview")}>
              Управление спейсом
            </SheetRow>
          ) : null}
          {canLeave ? (
            <SheetRow icon={LogOut} onClick={onLeave} danger>
              Покинуть спейс
            </SheetRow>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

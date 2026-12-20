import type { ReactNode } from "react";
import { Bell, BellOff, ChevronDown, Inbox, LogOut, Settings2, Shield, UserPlus, Users } from "lucide-react";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SwitchIndicator } from "@/components/ui/switch";
import type { SettingsTab } from "@/hooks/usePanel";
import { cn } from "@/lib/utils";

interface SpaceMenuProps {
  spaceId: number;
  name: string;
  avatarUrl?: string | null;
  /** «12 участников · вы создатель» */
  subtitle?: string;
  memberCount?: number;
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

const metaClass = "ml-auto font-mono text-[11px] leading-none text-muted-foreground";

function MenuRow({ icon, children, end, onSelect, danger }: { icon: ReactNode; children: ReactNode; end?: ReactNode; onSelect: () => void; danger?: boolean }) {
  return (
    <DropdownMenuItem
      onSelect={onSelect}
      className={cn("gap-[11px]", danger && "text-destructive focus:bg-destructive-soft focus:text-destructive [&_svg]:text-destructive")}
    >
      {icon}
      {children}
      {end}
    </DropdownMenuItem>
  );
}

/**
 * The space name in the sheet header opens this menu: invite, people, requests, roles, settings,
 * this space's notifications and leave. Admin rows a role can't use are left out, not greyed.
 */
export function SpaceMenu({
  spaceId,
  name,
  avatarUrl,
  subtitle,
  memberCount,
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
}: SpaceMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="-ml-1.5 flex min-w-0 items-center gap-2.5 rounded-tile py-[5px] pl-1.5 pr-2.5 text-left text-foreground transition-colors duration-fast hover:bg-hover data-[state=open]:bg-hover"
        >
          <SpaceAvatar name={name} avatarUrl={avatarUrl} seed={spaceId} className="h-[34px] w-[34px]" fallbackClassName="text-[12px]" />
          <span className="flex min-w-0 items-center gap-1 text-[18px] font-extrabold leading-[1.15] tracking-[-0.02em]">
            <span className="truncate">{name}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-faint-foreground" />
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" alignOffset={-2} sideOffset={3} className="w-[280px]">
        <div className="flex items-center gap-2.5 px-2.5 pb-2.5 pt-2">
          <SpaceAvatar name={name} avatarUrl={avatarUrl} seed={spaceId} className="h-[34px] w-[34px]" fallbackClassName="text-[12px]" />
          <span className="min-w-0">
            <b className="block truncate text-[13.5px] font-bold leading-[1.3]">{name}</b>
            {subtitle ? <small className="block truncate text-xs font-medium leading-[1.3] text-muted-foreground">{subtitle}</small> : null}
          </span>
        </div>
        <DropdownMenuSeparator />

        {canInvite ? (
          <MenuRow icon={<UserPlus className="h-4 w-4" />} onSelect={() => onOpenSettings("overview")}>
            Пригласить
          </MenuRow>
        ) : null}
        <MenuRow
          icon={<Users className="h-4 w-4" />}
          onSelect={() => onOpenSettings("members")}
          end={memberCount !== undefined ? <span className={metaClass}>{memberCount}</span> : null}
        >
          Участники
        </MenuRow>
        {canInvite ? (
          <MenuRow
            icon={<Inbox className="h-4 w-4" />}
            onSelect={() => onOpenSettings("requests")}
            end={
              pendingRequests > 0 ? (
                <span
                  className="ml-auto inline-grid h-5 min-w-5 place-items-center rounded-capsule bg-signal px-1.5 font-mono text-[11px] font-semibold leading-none tabular-nums text-signal-foreground"
                  aria-label={`${pendingRequests} новых`}
                >
                  {pendingRequests > 99 ? "99+" : pendingRequests}
                </span>
              ) : null
            }
          >
            Заявки
          </MenuRow>
        ) : null}
        {canReadRoles ? (
          <MenuRow
            icon={<Shield className="h-4 w-4" />}
            onSelect={() => onOpenSettings("roles")}
            end={rolesCount !== undefined ? <span className={metaClass}>{rolesCount}</span> : null}
          >
            Роли
          </MenuRow>
        ) : null}
        {canManageSpace ? (
          <MenuRow icon={<Settings2 className="h-4 w-4" />} onSelect={() => onOpenSettings("overview")}>
            Настройки спейса
          </MenuRow>
        ) : null}

        {notificationsOn !== undefined ? (
          <>
            <DropdownMenuSeparator />
            {/* Flips in place: the menu stays open so you see the switch move */}
            <DropdownMenuItem
              role="menuitemcheckbox"
              aria-checked={notificationsOn}
              onSelect={(event) => {
                event.preventDefault();
                onToggleNotifications(!notificationsOn);
              }}
              className="gap-[11px]"
            >
              {notificationsOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              Уведомления
              <SwitchIndicator checked={notificationsOn} className="ml-auto" />
            </DropdownMenuItem>
          </>
        ) : null}

        {canLeave ? (
          <>
            <DropdownMenuSeparator />
            <MenuRow icon={<LogOut className="h-4 w-4" />} onSelect={onLeave} danger>
              Покинуть спейс
            </MenuRow>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

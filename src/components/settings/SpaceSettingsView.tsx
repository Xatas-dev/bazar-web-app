import type { SettingsTab } from "@/hooks/usePanel";
import { cn } from "@/lib/utils";
import { SettingsGeneral } from "./SettingsGeneral";
import { SettingsMembers } from "./SettingsMembers";
import { SettingsRequests } from "./SettingsRequests";
import { SettingsRoles } from "./SettingsRoles";
import { SettingsModules } from "./SettingsModules";

export interface SpaceSettingsPermissions {
  isCreator: boolean;
  canWriteSpace: boolean;
  canDeleteSpace: boolean;
  canAddMember: boolean;
  canDeleteMember: boolean;
  canAssignRoles: boolean;
  canReadRoles: boolean;
  canCreateRoles: boolean;
  canEditRoles: boolean;
}

interface SpaceSettingsViewProps {
  spaceId: number;
  spaceName: string;
  avatarUrl?: string | null;
  permissions: SpaceSettingsPermissions;
  memberCount?: number;
  rolesCount?: number;
  pendingRequests: number;
  /** Requested section; sections the role can't open fall back to «Общее» */
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  draftName: string;
  setDraftName: (value: string) => void;
  onSaveName: (options?: { onSuccess?: () => void }) => void;
  isSavingName: boolean;
  onDeleteSpace: () => void;
}

interface NavEntry {
  tab: SettingsTab;
  label: string;
  meta?: number;
}

/**
 * Desktop space settings, inside the sheet: a section nav on the left and the section on the right.
 * Sections a role can't use are left out of the nav.
 */
export function SpaceSettingsView({
  spaceId,
  spaceName,
  avatarUrl,
  permissions,
  memberCount,
  rolesCount,
  pendingRequests,
  tab,
  onTabChange,
  draftName,
  setDraftName,
  onSaveName,
  isSavingName,
  onDeleteSpace,
}: SpaceSettingsViewProps) {
  const { canAddMember, canReadRoles, canDeleteSpace } = permissions;

  const entries: NavEntry[] = [
    { tab: "overview", label: "Общее" },
    { tab: "members", label: "Участники", meta: memberCount },
    ...(canReadRoles ? [{ tab: "roles" as const, label: "Роли", meta: rolesCount }] : []),
    ...(canAddMember ? [{ tab: "requests" as const, label: "Заявки", meta: pendingRequests || undefined }] : []),
    { tab: "modules", label: "Модули", meta: 2 },
  ];
  const active = entries.some((entry) => entry.tab === tab) ? tab : "overview";

  const navItemClass =
    "flex min-h-control w-full items-center gap-[11px] rounded-row px-2.5 text-left text-ui transition-colors duration-fast max-[1143px]:w-auto max-[1143px]:shrink-0";

  return (
    // One scroll for the whole settings area; nav and section sit in a centred block up to 1680px.
    // Sheets too narrow for nav (232) + section (520), i.e. windows under 1144px, get the nav as a
    // scrolling strip above the section instead.
    <div className="min-h-0 flex-1 overflow-y-auto">
    <div className="mx-auto flex min-h-full w-full max-w-[1680px] max-[1143px]:flex-col">
      <nav
        aria-label="Разделы настроек"
        className="grid w-[232px] shrink-0 content-start gap-0.5 border-r border-hairline px-3 py-4 max-[1143px]:flex max-[1143px]:w-auto max-[1143px]:overflow-x-auto max-[1143px]:border-b max-[1143px]:border-r-0 max-[1143px]:py-2"
      >
        {entries.map((entry) => (
          <button
            key={entry.tab}
            type="button"
            onClick={() => onTabChange(entry.tab)}
            aria-current={active === entry.tab ? "page" : undefined}
            className={cn(navItemClass, "text-foreground hover:bg-active", active === entry.tab && "bg-active")}
          >
            <span className="min-w-0 flex-1 truncate">{entry.label}</span>
            {entry.meta !== undefined ? (
              entry.tab === "requests" ? (
                <span className="inline-grid h-5 min-w-5 place-items-center rounded-capsule bg-signal px-1.5 font-mono text-[11px] font-semibold leading-none tabular-nums text-signal-foreground">
                  {entry.meta > 99 ? "99+" : entry.meta}
                </span>
              ) : (
                <span className="font-mono text-[11px] leading-none text-muted-foreground">{entry.meta}</span>
              )
            ) : null}
          </button>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        {active === "overview" ? (
          <SettingsGeneral
            spaceId={spaceId}
            spaceName={spaceName}
            avatarUrl={avatarUrl}
            canWriteSpace={permissions.canWriteSpace}
            canDeleteSpace={canDeleteSpace}
            canAddMember={canAddMember}
            draftName={draftName}
            setDraftName={setDraftName}
            onSave={onSaveName}
            isSaving={isSavingName}
            onDeleteSpace={onDeleteSpace}
          />
        ) : active === "members" ? (
          <SettingsMembers
            spaceId={spaceId}
            canAddMember={canAddMember}
            canDeleteMember={permissions.canDeleteMember}
            canAssignRoles={permissions.canAssignRoles}
          />
        ) : active === "requests" ? (
          <SettingsRequests spaceId={spaceId} />
        ) : active === "roles" ? (
          <SettingsRoles
            spaceId={spaceId}
            canCreate={permissions.canCreateRoles}
            canEdit={permissions.canEditRoles}
          />
        ) : (
          <SettingsModules />
        )}
      </div>
    </div>
    </div>
  );
}

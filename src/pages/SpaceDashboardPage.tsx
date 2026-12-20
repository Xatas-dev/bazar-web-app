import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useDeleteSpace, useDeleteUserFromSpace, usePatchSpace, useSpaces, useSpaceUsers } from "@/hooks/useSpaces";
import { useUser } from "@/hooks/useUser";
import { usePanel } from "@/hooks/usePanel";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import { confirmDialog } from "@/lib/dialogs";
import { Button } from "@/components/ui/button";
import { useGetRole, useGetRoles, useGetUserRoles } from "@/hooks/useRoles";
import { useJoinRequests } from "@/hooks/useJoinRequests";
import { Folder, Lock, MessageSquare, X } from "lucide-react";
import type { GetSpacesResponse } from "@/types/space";
import { ChatTab } from "@/components/chat/ChatTab";
import { StorageTab } from "@/components/storage/StorageTab";
import { getPermissionKey, SPACE_PERMISSIONS } from "@/lib/permissions";
import { Skeleton } from "@/components/ui/skeleton";
import { notify } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { SheetHeader } from "@/components/shell/SheetHeader";
import { SpaceSettingsView } from "@/components/settings/SpaceSettingsView";
import { SpaceMenu } from "@/components/shell/SpaceMenu";
import { ModuleRail, type ModuleRailItem } from "@/components/shell/ModuleRail";
import { PhoneSpaceHeader } from "@/components/phone/PhoneSpaceHeader";
import { PhoneTray, type PhoneTrayModule } from "@/components/phone/PhoneTray";
import { PhoneSpaceSheet } from "@/components/phone/PhoneSpaceSheet";
import { PhoneMembers } from "@/components/phone/PhoneMembers";
import { PhoneRequests } from "@/components/phone/PhoneRequests";
import { PhoneSettings } from "@/components/phone/PhoneSettings";
import { PhoneScreen } from "@/components/phone/PhoneScreen";
import { setOpenChat } from "@/services/pushService";
import { useSetSpacePushLevel, useSpacePushOn } from "@/hooks/usePushPreferences";
import { SettingsRoles } from "@/components/settings/SettingsRoles";

// `invisible` alone lags: buttons with `transition-all` animate their inherited `visibility`, so they
// linger after the switch. `opacity-0` on the panel hides everything instantly; `invisible` keeps
// the hidden tab out of focus order and the accessibility tree.
const workspaceContentClass =
  "mt-0 min-h-0 overflow-visible [grid-area:1/1] data-[state=inactive]:pointer-events-none data-[state=inactive]:invisible data-[state=inactive]:opacity-0";
/** «1 участник», «3 участника», «12 участников» */
function formatMemberCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? "участник"
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? "участника"
        : "участников";
  return `${count} ${word}`;
}

export default function SpaceDashboardPage() {
  const { spaceId } = useParams();
  const id = Number(spaceId);
  const { user } = useUser();
  const userId = user?.id;
  const { data: userRolesResponse } = useGetUserRoles(id, userId ? [userId] : []);
  const assignedRoleId = userRolesResponse?.roles && userRolesResponse.roles.length > 0 ? userRolesResponse.roles[0].id : undefined;
  const { data: assignedRole } = useGetRole(id, assignedRoleId as number | undefined);
   const [searchParams] = useSearchParams();
   const [workspaceTab, setWorkspaceTab] = useState<"chat" | "storage">("chat");

  const isCreator = !!userRolesResponse?.roles?.some((r) => r.isCreator === true);
  const allowedPermissions = isCreator ? new Set<string>() : new Set<string>((assignedRole?.actions || []).map(getPermissionKey));
  const canReadRoles = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.rolesRead);
  const canCreateRoles = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.rolesCreate);
  const canAssignRoles = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.rolesAssign);
  const canEditRoles = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.rolesEdit);
  const canDeleteSpace = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.spaceDelete);
  const canWriteSpace = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.spaceWrite);
  const canAddMember = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.spaceUserAdd);
  const canDeleteMember = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.spaceUserDelete);
  const canReadChat = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.chatRead);
  const canWriteChat = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.chatWrite);
  const canUploadStorage = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.storageUpload);
  const canDownloadStorage = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.storageDownload);
  const canDeleteStorage = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.storageDelete);
  const canReadStorage = isCreator ? true : allowedPermissions.has(SPACE_PERMISSIONS.storageRead);

  const deleteSpaceMutation = useDeleteSpace();
  const leaveSpaceMutation = useDeleteUserFromSpace();
  const queryClient = useQueryClient();
  const patchSpaceMutation = usePatchSpace();
  const { data: spacesData, isLoading: isSpacesLoading } = useSpaces();
  // Same cache entry as the «Участники» tab
  const { data: spaceUsersData } = useSpaceUsers(id);
  const memberCount = spaceUsersData?.users.length;
  // Counts for the space menu; same cache entries as the settings tabs
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const { data: rolesData } = useGetRoles(id, canReadRoles);
  const { data: joinRequestsData } = useJoinRequests(id, canAddMember);
  const navigate = useNavigate();

   const currentSpace = spacesData?.spaces.find((s) => s.id === id);
   const [spaceName, setSpaceName] = useState("");
  const panel = usePanel();
  // Phones: the tray element the chat composer renders into
  const [trayComposer, setTrayComposer] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (currentSpace) {
      setSpaceName(currentSpace.name);
    }
  }, [currentSpace]);

   useEffect(() => {
     setWorkspaceTab("chat");
   }, [id]);

  // Tabs opened at least once in this space stay mounted (lazy keep-alive)
  const [visitedTabs, setVisitedTabs] = useState<{ spaceId: number; tabs: string[] }>({ spaceId: id, tabs: [] });
  const visitedHere = visitedTabs.spaceId === id ? visitedTabs.tabs : [];
  if (!visitedHere.includes(workspaceTab)) {
    setVisitedTabs({ spaceId: id, tabs: [...visitedHere, workspaceTab] });
  }
  const isTabMounted = (tab: string) => tab === workspaceTab || visitedHere.includes(tab);

   useEffect(() => {
     const nextTab = searchParams.get("chatId") ? "chat" : searchParams.get("tab") ?? "chat";
     if (nextTab === "chat" || nextTab === "storage") {
       setWorkspaceTab(nextTab as "chat" | "storage");
     }
   }, [searchParams]);

  useEffect(() => {
    const permissionsResolved = isCreator || !!assignedRole;
    if (userRolesResponse && permissionsResolved) {
      if (!canReadChat && !canReadStorage) return;
      if (!canReadChat && workspaceTab === "chat") {
        setWorkspaceTab("storage");
      } else if (!canReadStorage && workspaceTab === "storage") {
        setWorkspaceTab("chat");
      }
    }
  }, [canReadChat, canReadStorage, workspaceTab, userRolesResponse, isCreator, assignedRole]);

  // This space's notifications for you (all devices): the toggle in the space menu / phone sheet
  const notificationsOn = useSpacePushOn(id);
  const setPushLevel = useSetSpacePushLevel();
  const toggleNotifications = (on: boolean) => setPushLevel.mutate({ spaceId: id, level: on ? "all" : "none" });

  // Push: the service worker skips chat notifications for a chat that's on screen,
  // and opening the chat clears the ones already shown (tag chat-{spaceId})
  const chatOnScreen = canReadChat && workspaceTab === "chat" && panel.active !== "space-settings";
  useEffect(() => {
    if (!chatOnScreen) return;
    setOpenChat(id);
    return () => setOpenChat(null);
  }, [chatOnScreen, id]);

  const handleDeleteSpace = async () => {
    const confirmed = await confirmDialog({
      title: "Удалить спейс?",
      description: "Чат, файлы и роли этого спейса будут удалены без возможности восстановления.",
      confirmLabel: "Удалить",
      destructive: true,
    });
    if (!confirmed) return;
    deleteSpaceMutation.mutate(id, {
      onSuccess: () => {
        navigate("/spaces", { replace: true });
      },
    });
  };

  // Phones: pop back to the space list when we came from it, otherwise go there
  // Same endpoint as removing a member in the Участники tab, with the current (iam) user's id
  const handleLeaveSpace = async () => {
    if (!userId) return;
    const confirmed = await confirmDialog({
      title: "Выйти из спейса?",
      description: "Вы потеряете доступ к чату и файлам. Вернуться можно только по приглашению.",
      confirmLabel: "Выйти",
      destructive: true,
    });
    if (!confirmed) return;
    leaveSpaceMutation.mutate(
      { spaceId: id, userId },
      {
        onSuccess: () => {
          queryClient.setQueryData<GetSpacesResponse>(["spaces"], (old) =>
            old ? { ...old, spaces: old.spaces.filter((space) => space.id !== id) } : old
          );
          navigate("/spaces", { replace: true });
        },
      }
    );
  };

  const handleBack = () => {
    if (panel.state.fromList) navigate(-1);
    else navigate("/spaces", { replace: true });
  };

  const handleUpdateSpace = (options?: { onSuccess?: () => void }) => {
    if (!spaceName.trim()) {
      notify.error.validation("Название спейса обязательно.");
      return;
    }

    patchSpaceMutation.mutate(
        { spaceId: id, name: spaceName.trim() },
        { onSuccess: () => options?.onSuccess?.() }
    );
  };

  const spaceTitle = currentSpace ? currentSpace.name : `Спейс #${id}`;
  // Counts and subtitle for the space menu (desktop) and the space sheet (phones)
  const pendingRequests = joinRequestsData?.pages[0]?.total ?? 0;
  // The roles response can come back without a `roles` array (e.g. no right to read roles)
  const rolesCount = Array.isArray(rolesData?.roles) ? rolesData.roles.filter((role) => role.isVisible).length : undefined;
  const roleLabel = isCreator ? "вы создатель" : assignedRole?.name ? `роль «${assignedRole.name}»` : null;
  const menuSubtitle =
    memberCount !== undefined ? [formatMemberCount(memberCount), roleLabel].filter(Boolean).join(" · ") : undefined;

  const workspaceContent =
    !canReadChat && !canReadStorage ? (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 pb-6">
        <div className="grid justify-items-center gap-2.5 text-center">
          <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-well text-faint-foreground">
            <Lock className="h-[22px] w-[22px]" />
          </span>
          <p className="text-heading">У вас нет доступа к модулям спейса</p>
          <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
            Обратитесь к администратору спейса, чтобы получить доступ.
          </p>
        </div>
      </div>
    ) : (
      // Both tabs share one grid cell; visited tabs stay mounted and the inactive one is only
      // made invisible, so switching is instant and keeps scroll position + the chat socket
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
        <TabsContent value="chat" forceMount={isTabMounted("chat") || undefined} className={workspaceContentClass}>
          <ChatTab
            spaceId={id}
            canWrite={canWriteChat}
            placeholder={isDesktop ? `Сообщение в «${spaceTitle}»` : "Сообщение"}
            composerTarget={isDesktop ? undefined : trayComposer}
          />
        </TabsContent>

        <TabsContent value="storage" forceMount={isTabMounted("storage") || undefined} className={workspaceContentClass}>
          {/* Desktop: the storage view starts under the sheet's frosted header */}
          <div className="h-full md:pt-sheet-header">
            <StorageTab spaceId={id} canUpload={canUploadStorage} canDownload={canDownloadStorage} canDelete={canDeleteStorage} />
          </div>
        </TabsContent>
      </div>
    );

  if (isDesktop) {
    // A module the role can't see isn't in the rail at all
    const modules: ModuleRailItem[] = [
      ...(canReadChat ? [{ id: "chat", label: "Чат", icon: MessageSquare }] : []),
      ...(canReadStorage ? [{ id: "storage", label: "Файлы", icon: Folder }] : []),
    ];
    // Adding modules has no API yet: admins get a «Скоро» note
    const handleAddModule = canWriteSpace
      ? () =>
          toast({
            title: "Скоро",
            description: "Новые модули появятся в одном из следующих обновлений.",
          })
      : undefined;
    const hasRail = modules.length > 0 || !!handleAddModule;
    // Desktop settings replace the module inside the sheet; the module stays mounted underneath
    // (chat socket, scroll position) and the rail shows no module as open
    const settingsOpen = panel.active === "space-settings";
    const settingsTab = panel.state.settingsTab ?? "overview";

    return (
      <Tabs
        value={workspaceTab}
        onValueChange={(value) => setWorkspaceTab(value as "chat" | "storage")}
        className="flex h-full min-h-0 overflow-clip"
      >
        <section className={cn("surface-sheet relative my-3 min-w-0 flex-1 overflow-hidden rounded-sheet", !hasRail && "mr-3")}>
          {/* Keyed so per-space state (reply draft, folder) resets; no fade — it read as a blink */}
          <div key={id} className={cn("absolute inset-0 flex flex-col", settingsOpen && "invisible")} aria-hidden={settingsOpen || undefined}>
            {workspaceContent}
          </div>

          {settingsOpen ? (
            <div className="absolute inset-0 z-[3] flex flex-col bg-surface pt-sheet-header">
              <SpaceSettingsView
                key={id}
                spaceId={id}
                spaceName={spaceTitle}
                avatarUrl={currentSpace?.avatarUrl}
                permissions={{
                  isCreator,
                  canWriteSpace,
                  canDeleteSpace,
                  canAddMember,
                  canDeleteMember,
                  canAssignRoles,
                  canReadRoles,
                  canCreateRoles,
                  canEditRoles,
                }}
                memberCount={memberCount}
                rolesCount={rolesCount}
                pendingRequests={pendingRequests}
                tab={settingsTab}
                onTabChange={(tab) => panel.replace({ settingsTab: tab, roleScreen: undefined })}
                draftName={spaceName}
                setDraftName={setSpaceName}
                onSaveName={handleUpdateSpace}
                isSavingName={patchSpaceMutation.isPending}
                onDeleteSpace={handleDeleteSpace}
              />
            </div>
          ) : null}

          <SheetHeader
            frosted={!settingsOpen && workspaceTab === "chat"}
            actions={
              settingsOpen ? (
                <Button variant="ghost" size="icon" onClick={panel.close} aria-label="Закрыть настройки" title="Закрыть настройки">
                  <X className="h-4 w-4" />
                </Button>
              ) : undefined
            }
            title={
              settingsOpen ? (
                <div className="grid min-w-0">
                  <h2 className="truncate text-[18px] font-extrabold leading-[1.15] tracking-[-0.02em]">Настройки спейса</h2>
                  <span className="truncate text-meta text-muted-foreground">{spaceTitle}</span>
                </div>
              ) : isSpacesLoading ? (
                <div className="flex items-center gap-2.5">
                  <Skeleton className="h-[34px] w-[34px] rounded-space" />
                  <Skeleton className="h-5 w-40" />
                </div>
              ) : (
                <SpaceMenu
                  spaceId={id}
                  name={spaceTitle}
                  avatarUrl={currentSpace?.avatarUrl}
                  subtitle={menuSubtitle}
                  memberCount={memberCount}
                  rolesCount={rolesCount}
                  pendingRequests={pendingRequests}
                  canInvite={canAddMember}
                  canReadRoles={canReadRoles}
                  canManageSpace={canWriteSpace || canDeleteSpace}
                  canLeave={!!userId && !leaveSpaceMutation.isPending}
                  notificationsOn={notificationsOn}
                  onToggleNotifications={toggleNotifications}
                  onOpenSettings={(tab) => panel.open("space-settings", { settingsTab: tab })}
                  onLeave={handleLeaveSpace}
                />
              )
            }
          />
        </section>

        {hasRail ? (
          <div className="ml-3 flex">
            <ModuleRail
              modules={modules}
              active={settingsOpen ? "" : workspaceTab}
              onSelect={(tab) => {
                if (settingsOpen) panel.close();
                setWorkspaceTab(tab as "chat" | "storage");
              }}
              onAdd={handleAddModule}
            />
          </div>
        ) : null}

      </Tabs>
    );
  }

  // Phones: space settings are full-screen pages over the space; sections the role can't open
  // fall back to «Настройки».
  const phoneSettingsTab = panel.state.settingsTab ?? "overview";
  const phoneSettings =
    phoneSettingsTab === "members" ? (
      <PhoneMembers
        spaceId={id}
        canAddMember={canAddMember}
        canDeleteMember={canDeleteMember}
        canAssignRoles={canAssignRoles}
        onBack={panel.back}
      />
    ) : phoneSettingsTab === "requests" && canAddMember ? (
      <PhoneRequests spaceId={id} onBack={panel.back} />
    ) : phoneSettingsTab === "roles" && canReadRoles ? (
      <PhoneScreen onBack={panel.back}>
        <SettingsRoles spaceId={id} canCreate={canCreateRoles} canEdit={canEditRoles} />
      </PhoneScreen>
    ) : (
      <PhoneSettings
        spaceId={id}
        spaceName={spaceTitle}
        avatarUrl={currentSpace?.avatarUrl}
        canWriteSpace={canWriteSpace}
        canDeleteSpace={canDeleteSpace}
        canAddMember={canAddMember}
        canReadRoles={canReadRoles}
        memberCount={memberCount}
        rolesCount={rolesCount}
        pendingRequests={pendingRequests}
        draftName={spaceName}
        setDraftName={setSpaceName}
        onSave={handleUpdateSpace}
        isSaving={patchSpaceMutation.isPending}
        onDeleteSpace={handleDeleteSpace}
        onOpenMembers={() => panel.push({ settingsTab: "members" })}
        onOpenRequests={() => panel.push({ settingsTab: "requests" })}
        onOpenRoles={() => panel.push({ settingsTab: "roles" })}
        onBack={panel.back}
      />
    );

  // Phones: full-bleed surface, a floating header on top and the tray (composer + modules) below
  const phoneModules: PhoneTrayModule[] = [
    ...(canReadChat ? [{ id: "chat", label: "Чат", icon: MessageSquare }] : []),
    ...(canReadStorage ? [{ id: "storage", label: "Файлы", icon: Folder }] : []),
  ];

  return (
    <Tabs
      value={workspaceTab}
      onValueChange={(value) => setWorkspaceTab(value as "chat" | "storage")}
      className="relative h-full min-h-0 overflow-hidden bg-surface [--phone-top:calc(env(safe-area-inset-top)+64px)]"
    >
      {/* Keyed so per-space state (reply draft, folder) resets */}
      <div key={id} className="absolute inset-0 flex flex-col">
        {workspaceContent}
      </div>

      <PhoneSpaceHeader
        spaceId={id}
        name={spaceTitle}
        avatarUrl={currentSpace?.avatarUrl}
        isLoading={isSpacesLoading}
        onBack={handleBack}
        onOpenSpace={() => panel.open("space-sheet")}
      />

      <PhoneSpaceSheet
        open={panel.active === "space-sheet"}
        onClose={panel.close}
        spaceId={id}
        name={spaceTitle}
        avatarUrl={currentSpace?.avatarUrl}
        subtitle={menuSubtitle}
        rolesCount={rolesCount}
        pendingRequests={pendingRequests}
        canInvite={canAddMember}
        canReadRoles={canReadRoles}
        canManageSpace={canWriteSpace || canDeleteSpace}
        canLeave={!!userId && !leaveSpaceMutation.isPending}
        notificationsOn={notificationsOn}
        onToggleNotifications={toggleNotifications}
        onOpenSettings={(tab) => panel.open("space-settings", { settingsTab: tab })}
        onLeave={() => {
          panel.close();
          void handleLeaveSpace();
        }}
      />

      {phoneModules.length > 0 ? (
        <PhoneTray
          modules={phoneModules}
          active={workspaceTab}
          onSelect={(tab) => setWorkspaceTab(tab as "chat" | "storage")}
          composerRef={setTrayComposer}
          showComposer={workspaceTab === "chat"}
        />
      ) : null}

      {panel.active === "space-settings" ? phoneSettings : null}
    </Tabs>
  );
}

import { useMemo, useState } from "react";
import { Check, EllipsisVertical, Search, Shield, UserMinus, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/PersonAvatar";
import { useDeleteUserFromSpace, useSpaceUsers } from "@/hooks/useSpaces";
import { useAssignRoleToUser, useGetRoles } from "@/hooks/useRoles";
import { useUser } from "@/hooks/useUser";
import { confirmDialog } from "@/lib/dialogs";
import type { UserInSpaceDto } from "@/types/space";
import { AddMemberField } from "./AddMemberField";

interface SettingsMembersProps {
  spaceId: number;
  canAddMember: boolean;
  canDeleteMember: boolean;
  canAssignRoles: boolean;
}

const ROW_GRID = "grid grid-cols-[40px_minmax(0,1fr)_140px_36px] items-center gap-3.5";

const nameOf = (user: UserInSpaceDto) => user.displayName || user.username || "Пользователь";

function MemberRowSkeleton() {
  return (
    <div className={`${ROW_GRID} border-b border-hairline py-2.5`}>
      <Skeleton className="h-9 w-9 rounded-full" />
      <div className="grid gap-1.5">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-[22px] w-20 rounded-capsule" />
    </div>
  );
}

/** «Участники»: search, add someone, and everyone in the space with their role */
export function SettingsMembers({
  spaceId,
  canAddMember,
  canDeleteMember,
  canAssignRoles,
}: SettingsMembersProps) {
  const { user: me } = useUser();
  const { data, isLoading } = useSpaceUsers(spaceId);
  const { data: rolesData } = useGetRoles(spaceId, canAssignRoles);
  const assignRole = useAssignRoleToUser();
  const removeUser = useDeleteUserFromSpace();
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const users = useMemo(() => data?.users ?? [], [data]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => `${user.displayName ?? ""} ${user.username ?? ""}`.toLowerCase().includes(query));
  }, [users, search]);
  const roles = rolesData?.roles ?? [];
  const memberUserIds = useMemo(() => new Set(users.map((user) => user.userId)), [users]);

  const handleRemove = async (user: UserInSpaceDto) => {
    const confirmed = await confirmDialog({
      title: `Удалить ${nameOf(user)} из спейса?`,
      description: "Участник потеряет доступ к чату и файлам. Вернуться можно только по приглашению.",
      confirmLabel: "Удалить",
      destructive: true,
    });
    if (confirmed) removeUser.mutate({ spaceId, userId: user.userId });
  };

  return (
    <div className="grid content-start gap-[18px] px-8 py-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="flex-1 text-[18px] font-extrabold tracking-[-0.02em]">
          Участники{data ? ` · ${users.length}` : ""}
        </h2>
        <div className="relative flex w-[260px] max-w-full items-center">
          <Search className="pointer-events-none absolute left-[13px] h-4 w-4 text-faint-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Найти участника"
            aria-label="Найти участника"
            className="h-[38px] rounded-capsule border-transparent bg-well pl-[38px] pointer-coarse:h-[38px]"
          />
        </div>
        {canAddMember ? (
          <Button onClick={() => setIsAddOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Добавить в спейс
          </Button>
        ) : null}
      </div>

      {/* Stays open after each add, so several people can be added in a row */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-[480px] max-sm:top-[12%] max-sm:translate-y-0">
          <DialogHeader className="pr-6 text-left">
            <DialogTitle className="text-[20px] font-extrabold leading-[26px] tracking-[-0.02em]">Добавить в спейс</DialogTitle>
            <DialogDescription>Введите имя пользователя — человек сразу станет участником.</DialogDescription>
          </DialogHeader>
          <AddMemberField spaceId={spaceId} memberUserIds={memberUserIds} />
        </DialogContent>
      </Dialog>

      {/* Wide sheets: members flow into columns of at least 480px */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(480px,100%),1fr))] gap-x-10">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <MemberRowSkeleton key={i} />)
          : filtered.map((user) => {
              const name = nameOf(user);
              const isMe = user.userId === me?.id;
              const canAssign = canAssignRoles && !user.creator;
              const canRemove = canDeleteMember && !user.creator && !isMe;
              return (
                <div key={user.userId} className={`${ROW_GRID} border-b border-hairline py-2.5`}>
                  <PersonAvatar name={name} avatarUrl={user.avatarUrl} seed={user.userId} className="h-9 w-9 text-[12px]" />
                  <span className="grid min-w-0">
                    <b className="truncate text-[14px] font-[650]">{name}</b>
                    <span className="truncate text-meta text-muted-foreground">
                      {[user.username, isMe ? "вы" : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="min-w-0">
                    {user.creator ? (
                      <Badge>Создатель</Badge>
                    ) : user.role && user.role.isVisible ? (
                      <Badge variant="secondary" className="max-w-full">
                        <span className="truncate">{user.role.name}</span>
                      </Badge>
                    ) : null}
                  </span>
                  {canAssign || canRemove ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Действия: ${name}`} title="Действия с участником">
                          <EllipsisVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canAssign ? (
                          <DropdownMenuSub>
                            <DropdownMenuSubTrigger className="gap-[11px]">
                              <Shield className="h-4 w-4" />
                              Назначить роль
                            </DropdownMenuSubTrigger>
                            <DropdownMenuSubContent>
                              {roles.length === 0 ? (
                                <DropdownMenuItem disabled>Нет ролей</DropdownMenuItem>
                              ) : (
                                roles.map((role) => {
                                  const current = user.role?.id === role.id;
                                  return (
                                    <DropdownMenuItem
                                      key={role.id}
                                      className="gap-[11px]"
                                      disabled={assignRole.isPending}
                                      onSelect={() => !current && assignRole.mutate({ spaceId, userId: user.userId, roleId: role.id })}
                                    >
                                      <span className="min-w-0 flex-1 truncate">{role.name}</span>
                                      {current ? <Check className="h-4 w-4 !text-primary-text" aria-label="Текущая роль" /> : null}
                                    </DropdownMenuItem>
                                  );
                                })
                              )}
                            </DropdownMenuSubContent>
                          </DropdownMenuSub>
                        ) : null}
                        {canRemove ? (
                          <>
                            {canAssign ? <DropdownMenuSeparator /> : null}
                            <DropdownMenuItem
                              className="gap-[11px] text-destructive focus:bg-destructive-soft focus:text-destructive [&_svg]:text-destructive"
                              onSelect={() => handleRemove(user)}
                            >
                              <UserMinus className="h-4 w-4" />
                              Удалить из спейса
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <span />
                  )}
                </div>
              );
            })}
        {!isLoading && search.trim() && filtered.length === 0 ? (
          <p className="col-span-full py-6 text-center text-[13.5px] text-muted-foreground">Никого не нашли по запросу «{search.trim()}»</p>
        ) : null}
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { Check, EllipsisVertical, Search, UserMinus, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PersonAvatar } from "@/components/PersonAvatar";
import { AddMemberField } from "@/components/settings/AddMemberField";
import { useDeleteUserFromSpace, useSpaceUsers } from "@/hooks/useSpaces";
import { useAssignRoleToUser, useGetRoles } from "@/hooks/useRoles";
import { useUser } from "@/hooks/useUser";
import { confirmDialog } from "@/lib/dialogs";
import type { UserInSpaceDto } from "@/types/space";
import { PhoneScreen, PhoneScreenTitle } from "./PhoneScreen";
import { floatButtonClass } from "./floating";

interface PhoneMembersProps {
  spaceId: number;
  canAddMember: boolean;
  canDeleteMember: boolean;
  canAssignRoles: boolean;
  onBack: () => void;
}

const nameOf = (user: UserInSpaceDto) => user.displayName || user.username || "Пользователь";

/** Phone «Участники»: search, add someone, everyone with their role */
export function PhoneMembers({ spaceId, canAddMember, canDeleteMember, canAssignRoles, onBack }: PhoneMembersProps) {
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
    <PhoneScreen
      onBack={onBack}
      actions={
        canAddMember ? (
          <button type="button" onClick={() => setIsAddOpen(true)} aria-label="Добавить в спейс" className={floatButtonClass}>
            <UserPlus className="h-5 w-5" />
          </button>
        ) : null
      }
    >
      <PhoneScreenTitle meta={data ? users.length : undefined}>Участники</PhoneScreenTitle>

      <div className="relative mx-4 mb-2.5 flex items-center">
        <Search className="pointer-events-none absolute left-[13px] h-4 w-4 text-faint-foreground" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Найти участника"
          aria-label="Найти участника"
          className="h-control-touch rounded-capsule border-transparent bg-well pl-[38px] text-[16px]"
        />
      </div>

      <div>
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-hairline px-[18px] py-2.5">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))
          : filtered.map((user) => {
              const name = nameOf(user);
              const isMe = user.userId === me?.id;
              const canAssign = canAssignRoles && !user.creator;
              const canRemove = canDeleteMember && !user.creator && !isMe;
              return (
                <div key={user.userId} className="flex min-h-[60px] items-center gap-3 border-b border-hairline py-2.5 pl-[18px] pr-2">
                  <PersonAvatar name={name} avatarUrl={user.avatarUrl} seed={user.userId} className="h-10 w-10 shrink-0 text-[13px]" />
                  <span className="grid min-w-0 flex-1">
                    <b className="truncate text-[15px] font-semibold leading-5">
                      {name}
                      {isMe ? <span className="font-medium text-muted-foreground"> (вы)</span> : null}
                    </b>
                    {user.username && user.displayName ? (
                      <span className="truncate text-meta text-muted-foreground">{user.username}</span>
                    ) : null}
                  </span>
                  {user.creator ? (
                    <Badge className="shrink-0">Создатель</Badge>
                  ) : user.role && user.role.isVisible ? (
                    <Badge variant="secondary" className="max-w-[40%] shrink-0">
                      <span className="truncate">{user.role.name}</span>
                    </Badge>
                  ) : null}
                  {canAssign || canRemove ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0" aria-label={`Действия: ${name}`}>
                          <EllipsisVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-[min(280px,calc(100vw-32px))]">
                        {canAssign ? (
                          <>
                            <DropdownMenuLabel className="text-meta text-muted-foreground">Роль</DropdownMenuLabel>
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
                          </>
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
                  ) : null}
                </div>
              );
            })}
        {!isLoading && search.trim() && filtered.length === 0 ? (
          <p className="px-[18px] py-6 text-center text-[13.5px] text-muted-foreground">Никого не нашли по запросу «{search.trim()}»</p>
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
    </PhoneScreen>
  );
}

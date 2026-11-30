import type { ComponentType } from "react";
import { ChevronRight, Folder, Inbox, Link2, Loader2, MessageSquare, Plus, Shield, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SpaceAvatarEditor } from "@/components/spaces/SpaceAvatarEditor";
import { useSpaceJoinLink } from "@/hooks/useJoinRequests";
import { toast } from "@/hooks/use-toast";
import { notify } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { PhoneScreen, PhoneScreenTitle } from "./PhoneScreen";

interface PhoneSettingsProps {
  spaceId: number;
  spaceName: string;
  avatarUrl?: string | null;
  canWriteSpace: boolean;
  canDeleteSpace: boolean;
  canAddMember: boolean;
  canReadRoles: boolean;
  memberCount?: number;
  rolesCount?: number;
  pendingRequests?: number;
  draftName: string;
  setDraftName: (value: string) => void;
  onSave: (options?: { onSuccess?: () => void }) => void;
  isSaving: boolean;
  onDeleteSpace: () => void;
  onOpenMembers: () => void;
  onOpenRequests: () => void;
  onOpenRoles: () => void;
  onBack: () => void;
}

/** Rounded shelf card holding rows (modules, links) */
const cardClass = "grid overflow-hidden rounded-[18px] bg-shelf";
const rowClass =
  "flex min-h-[50px] items-center gap-3 border-b border-hairline px-3.5 text-[15px] last:border-b-0";

function LinkRow({ icon: Icon, label, meta, onClick }: { icon: ComponentType<{ className?: string }>; label: string; meta?: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(rowClass, "text-left text-foreground transition-colors duration-fast active:bg-hover focus-visible:bg-hover focus-visible:outline-none")}>
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="flex-1">{label}</span>
      {meta !== undefined ? <span className="font-mono text-[12px] font-medium leading-none text-muted-foreground">{meta}</span> : null}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

/** Phone «Настройки» of a space: avatar, name, modules, people, requests and roles, invite link, delete */
export function PhoneSettings({
  spaceId,
  spaceName,
  avatarUrl,
  canWriteSpace,
  canDeleteSpace,
  canAddMember,
  canReadRoles,
  memberCount,
  rolesCount,
  pendingRequests,
  draftName,
  setDraftName,
  onSave,
  isSaving,
  onDeleteSpace,
  onOpenMembers,
  onOpenRequests,
  onOpenRoles,
  onBack,
}: PhoneSettingsProps) {
  const { data: link, isLoading: isLinkLoading, isError: isLinkError } = useSpaceJoinLink(spaceId, canAddMember);
  const trimmed = draftName.trim();
  const isDirty = trimmed !== spaceName;

  const handleCopy = async () => {
    if (!link?.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      toast({ title: "Ссылка скопирована", description: "Отправьте её тем, кого хотите пригласить." });
    } catch {
      notify.error.generic("Не удалось скопировать ссылку. Попробуйте ещё раз.");
    }
  };

  return (
    <PhoneScreen
      onBack={onBack}
      actions={
        canWriteSpace ? (
          <Button
            size="lg"
            className="h-control-touch rounded-capsule px-5 shadow-float"
            onClick={() => onSave()}
            disabled={!isDirty || !trimmed || isSaving}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Сохранить
          </Button>
        ) : null
      }
    >
      <PhoneScreenTitle>Настройки</PhoneScreenTitle>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] px-[18px] pt-1">
        <div className="justify-self-center">
          <SpaceAvatarEditor
            key={spaceId}
            spaceId={spaceId}
            name={spaceName}
            avatarUrl={avatarUrl}
            canEdit={canWriteSpace}
            onNoPermission={() => notify.error.forbidden()}
            variant="compact"
          />
        </div>

        <div className="grid gap-1.5">
          {canWriteSpace ? (
            <>
              <Label htmlFor="phone-space-name" className="text-[13px] font-[650] leading-[18px]">
                Название
              </Label>
              <Input
                id="phone-space-name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && isDirty && trimmed) onSave();
                }}
                disabled={isSaving}
                enterKeyHint="done"
                aria-describedby="phone-space-name-hint"
                className="text-[16px]"
              />
              <span id="phone-space-name-hint" className="text-meta text-faint-foreground">
                Его видят все участники
              </span>
            </>
          ) : (
            <>
              <span className="text-[13px] font-[650] leading-[18px]">Название</span>
              <p className="text-title">{spaceName}</p>
              <span className="text-meta text-faint-foreground">Название и аватар меняют участники с правом редактировать спейс</span>
            </>
          )}
        </div>

        <section aria-labelledby="phone-modules-title" className="grid gap-2">
          <h3 id="phone-modules-title" className="text-[13px] font-bold">
            Модули
          </h3>
          <div className={cardClass}>
            <div className={rowClass}>
              <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
              Чат
            </div>
            <div className={rowClass}>
              <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
              Файлы
            </div>
            {/* Adding modules has no API yet */}
            {canWriteSpace ? (
              <button
                type="button"
                onClick={() => toast({ title: "Скоро", description: "Новые модули появятся в одном из следующих обновлений." })}
                className={cn(rowClass, "font-semibold text-primary-text transition-colors duration-fast active:bg-hover")}
              >
                <span className="-ml-1 grid h-7 w-7 place-items-center rounded-[9px] border-[1.5px] border-dashed border-current">
                  <Plus className="h-4 w-4" />
                </span>
                Добавить модуль
              </button>
            ) : null}
          </div>
        </section>

        <div className={cardClass}>
          <LinkRow icon={Users} label="Участники" meta={memberCount} onClick={onOpenMembers} />
          {canAddMember ? <LinkRow icon={Inbox} label="Заявки" meta={pendingRequests} onClick={onOpenRequests} /> : null}
          {canReadRoles ? <LinkRow icon={Shield} label="Роли" meta={rolesCount} onClick={onOpenRoles} /> : null}
        </div>

        {canAddMember ? (
          <section aria-labelledby="phone-invite-title" className="grid grid-cols-[minmax(0,1fr)] gap-2">
            <h3 id="phone-invite-title" className="text-[13px] font-bold">
              Ссылка-приглашение
            </h3>
            <div className="flex min-h-[50px] items-center gap-2.5 rounded-[18px] bg-shelf py-1.5 pl-3.5 pr-1.5">
              <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" />
              {isLinkLoading ? (
                <Skeleton className="h-4 flex-1" />
              ) : (
                <span className="min-w-0 flex-1 truncate font-mono text-[13px] font-medium">
                  {isLinkError || !link ? "Не удалось получить ссылку" : link.url.replace(/^https?:\/\//, "")}
                </span>
              )}
              <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!link?.url}>
                Скопировать
              </Button>
            </div>
            <span className="text-meta text-muted-foreground">По ссылке человек отправляет заявку. Принять её можно в «Заявках».</span>
          </section>
        ) : null}

        {canDeleteSpace ? (
          <Button
            variant="ghost"
            size="lg"
            onClick={onDeleteSpace}
            className="h-control-touch text-destructive hover:bg-destructive-soft hover:text-destructive [&_svg]:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Удалить спейс
          </Button>
        ) : null}
      </div>
    </PhoneScreen>
  );
}

import { useEffect, useState } from "react";
import { Check, Link2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpaceAvatarEditor } from "@/components/spaces/SpaceAvatarEditor";
import { notify } from "@/lib/notifications";
import { Skeleton } from "@/components/ui/skeleton";
import { useSpaceJoinLink } from "@/hooks/useJoinRequests";
import { toast } from "@/hooks/use-toast";

interface SettingsGeneralProps {
  spaceId: number;
  spaceName: string;
  avatarUrl?: string | null;
  canWriteSpace: boolean;
  canDeleteSpace: boolean;
  /** space_user:ADD — shows the invite link */
  canAddMember: boolean;
  draftName: string;
  setDraftName: (value: string) => void;
  onSave: (options?: { onSuccess?: () => void }) => void;
  isSaving: boolean;
  onDeleteSpace: () => void;
}

/** «Общее»: avatar, name and the danger zone */
export function SettingsGeneral({
  spaceId,
  spaceName,
  avatarUrl,
  canWriteSpace,
  canDeleteSpace,
  canAddMember,
  draftName,
  setDraftName,
  onSave,
  isSaving,
  onDeleteSpace,
}: SettingsGeneralProps) {
  const { data: link, isLoading: isLinkLoading, isError: isLinkError } = useSpaceJoinLink(spaceId, canAddMember);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    if (!link?.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast({ title: "Ссылка скопирована", description: "Отправьте её тем, кого хотите пригласить." });
    } catch {
      notify.error.generic("Не удалось скопировать ссылку. Попробуйте ещё раз.");
    }
  };

  const trimmed = draftName.trim();
  const isDirty = trimmed !== spaceName;

  return (
    <div className="grid max-w-[720px] content-start gap-6 px-8 py-6">
      <div className="flex flex-wrap items-center gap-8">
        <SpaceAvatarEditor
          key={spaceId}
          spaceId={spaceId}
          name={spaceName}
          avatarUrl={avatarUrl}
          canEdit={canWriteSpace}
          onNoPermission={() => notify.error.forbidden()}
          variant="compact"
        />
        <div className="grid min-w-0 flex-[1_1_300px] gap-1.5">
          {canWriteSpace ? (
            <>
              <Label htmlFor="space-settings-name" className="text-[13px] font-[650] leading-[18px]">
                Название
              </Label>
              <Input
                id="space-settings-name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && isDirty && trimmed) onSave();
                }}
                disabled={isSaving}
                aria-describedby="space-settings-name-hint"
              />
              <span id="space-settings-name-hint" className="text-meta text-faint-foreground">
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
      </div>

      {canWriteSpace ? (
        <div className="flex gap-2 pt-1">
          <Button onClick={() => onSave()} disabled={!isDirty || !trimmed || isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Сохранить
          </Button>
          <Button variant="secondary" onClick={() => setDraftName(spaceName)} disabled={!isDirty || isSaving}>
            Отменить
          </Button>
        </div>
      ) : null}

      {canAddMember ? (
        <section aria-labelledby="space-invite-title" className="grid gap-2.5 border-t border-hairline pt-5">
          <h3 id="space-invite-title" className="text-[15px] font-bold">
            Ссылка-приглашение
          </h3>
          <div className="grid gap-1.5">
            <Label htmlFor="space-invite-link" className="text-[13px] font-[650] leading-[18px]">
              Ссылка
            </Label>
            {isLinkLoading ? (
              <Skeleton className="h-10" />
            ) : (
              <Input
                id="space-invite-link"
                readOnly
                value={isLinkError || !link ? "" : link.url.replace(/^https?:\/\//, "")}
                placeholder={isLinkError ? "Не удалось получить ссылку" : undefined}
                onFocus={(e) => e.currentTarget.select()}
                aria-describedby="space-invite-hint"
              />
            )}
            <span id="space-invite-hint" className="text-meta text-faint-foreground">
              По ссылке человек отправляет заявку. Принять её можно в «Заявках».
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleCopy} disabled={!link?.url}>
              {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {copied ? "Скопировано" : "Скопировать ссылку"}
            </Button>
          </div>
        </section>
      ) : null}

      {canDeleteSpace ? (
        <section
          aria-labelledby="space-danger-title"
          className="grid gap-1.5 rounded-float border border-destructive/30 bg-destructive-soft p-[18px]"
        >
          <h3 id="space-danger-title" className="text-[15px] font-[750] leading-5">
            Опасная зона
          </h3>
          <p className="text-[13px] font-medium leading-[18px] text-muted-foreground">
            Удаление спейса нельзя отменить: чат и файлы исчезнут для всех участников.
          </p>
          <div className="flex flex-wrap gap-2 pt-1.5">
            <Button variant="destructive" size="sm" onClick={onDeleteSpace}>
              <Trash2 className="h-4 w-4" />
              Удалить спейс
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Lock, Pencil, Plus, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateRole, useGetActions, useGetRole, useGetRoles, useUpdateRole } from "@/hooks/useRoles";
import { useSpaceUsers } from "@/hooks/useSpaces";
import { confirmDialog } from "@/lib/dialogs";
import { notify } from "@/lib/notifications";
import { groupActionsByResource } from "@/lib/role-attributes";
import { spiceDotClass, spiceFor } from "@/lib/spice";
import { cn } from "@/lib/utils";

interface SettingsRolesProps {
  spaceId: number;
  canCreate: boolean;
  canEdit: boolean;
}

/** Which role the editor shows: an existing one, or a new one being created */
type Selection = { kind: "role"; roleId: number } | { kind: "new" } | null;

interface Draft {
  name: string;
  isVisible: boolean;
  actions: Set<number>;
}

const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((id) => b.has(id));

/** «12 участников» */
function membersLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11 ? "участник" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "участника" : "участников";
  return `${count} ${word}`;
}

/** «Роли»: role list on the left, its permissions on the right. Changes are saved from a bar. */
export function SettingsRoles({ spaceId, canCreate, canEdit }: SettingsRolesProps) {
  const { data: rolesData, isLoading: isLoadingRoles } = useGetRoles(spaceId);
  const { data: actionsData } = useGetActions(spaceId);
  const { data: usersData } = useSpaceUsers(spaceId);
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  const roles = useMemo(() => rolesData?.roles ?? [], [rolesData]);
  const groupedActions = useMemo(() => groupActionsByResource(actionsData?.actions ?? []), [actionsData]);
  const memberCountByRole = useMemo(() => {
    const counts = new Map<number, number>();
    for (const user of usersData?.users ?? []) {
      if (user.role && !user.creator) counts.set(user.role.id, (counts.get(user.role.id) ?? 0) + 1);
    }
    return counts;
  }, [usersData]);

  const [selection, setSelection] = useState<Selection>(null);
  // First role opens by default
  const effective: Selection = selection ?? (roles[0] ? { kind: "role", roleId: roles[0].id } : null);
  const selectedRoleId = effective?.kind === "role" ? effective.roleId : undefined;
  const { data: role, isLoading: isLoadingRole } = useGetRole(spaceId, selectedRoleId);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // What the draft is compared against: the saved role, or an empty new role
  const baseline = useMemo<Draft | null>(() => {
    if (effective?.kind === "new") return { name: "", isVisible: true, actions: new Set() };
    if (role && role.id === selectedRoleId) {
      return { name: role.name ?? "", isVisible: role.isVisible, actions: new Set((role.actions ?? []).map((a) => a.id)) };
    }
    return null;
  }, [effective?.kind, role, selectedRoleId]);

  // A freshly loaded (or saved) role resets the draft
  useEffect(() => {
    setDraft(baseline ? { ...baseline, actions: new Set(baseline.actions) } : null);
    setIsRenaming(effective?.kind === "new");
  }, [baseline, effective?.kind]);

  useEffect(() => {
    if (isRenaming) nameInputRef.current?.focus();
  }, [isRenaming]);

  const isNew = effective?.kind === "new";
  const isDirty =
    !!draft && !!baseline && (isNew || draft.name.trim() !== baseline.name || draft.isVisible !== baseline.isVisible || !sameSet(draft.actions, baseline.actions));
  const editable = isNew ? canCreate : canEdit;
  const isSaving = createRole.isPending || updateRole.isPending;

  const select = async (next: Selection) => {
    if (isDirty) {
      const confirmed = await confirmDialog({
        title: "Отменить изменения?",
        description: "Изменения в этой роли не сохранены.",
        confirmLabel: "Отменить изменения",
        cancelLabel: "Остаться",
        destructive: true,
      });
      if (!confirmed) return;
    }
    setSelection(next);
  };

  const toggleAction = (actionId: number) =>
    setDraft((prev) => {
      if (!prev) return prev;
      const actions = new Set(prev.actions);
      if (actions.has(actionId)) actions.delete(actionId);
      else actions.add(actionId);
      return { ...prev, actions };
    });

  const handleSave = () => {
    if (!draft) return;
    const name = draft.name.trim();
    if (!name) {
      notify.error.validation("Введите название роли.");
      setIsRenaming(true);
      return;
    }
    if (draft.actions.size === 0) {
      notify.error.validation("Выберите хотя бы одно право.");
      return;
    }
    const actions = [...draft.actions].map((id) => ({ id }));
    if (isNew) {
      createRole.mutate(
        { spaceId, name, isVisible: draft.isVisible, actions },
        { onSuccess: (created) => setSelection({ kind: "role", roleId: created.id }) }
      );
    } else if (selectedRoleId !== undefined) {
      updateRole.mutate(
        { spaceId, roleId: selectedRoleId, payload: { name, isVisible: draft.isVisible, actions } },
        { onSuccess: () => setIsRenaming(false) }
      );
    }
  };

  const handleDiscard = () => {
    if (isNew) {
      setSelection(null);
      return;
    }
    if (baseline) setDraft({ ...baseline, actions: new Set(baseline.actions) });
    setIsRenaming(false);
  };

  const dotFor = (id: number | "new") => spiceDotClass[spiceFor(id === "new" ? "new" : `role-${id}`)];

  return (
    <div className="flex flex-wrap content-start gap-6 px-8 py-5 max-md:px-[18px] max-md:pt-0">
      {/* Role list */}
      <div className="grid max-w-[280px] flex-[1_1_240px] content-start gap-2 max-md:max-w-none">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold tracking-[-0.02em] max-md:text-large-title">Роли</h2>
          {canCreate ? (
            <Button size="sm" onClick={() => select({ kind: "new" })} disabled={isNew}>
              <Plus className="h-4 w-4" />
              Создать роль
            </Button>
          ) : null}
        </div>

        {isLoadingRoles
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[62px] rounded-tile" />)
          : roles.map((item) => {
              const isActive = effective?.kind === "role" && effective.roleId === item.id;
              const count = memberCountByRole.get(item.id) ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => !isActive && select({ kind: "role", roleId: item.id })}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-3 rounded-tile border border-hairline px-3.5 py-3 text-left transition-colors duration-fast",
                    isActive ? "bg-active shadow-tile" : "bg-surface hover:bg-hover"
                  )}
                >
                  <i aria-hidden className={cn("h-2.5 w-2.5 rounded-full", dotFor(item.id))} />
                  <span className="grid min-w-0">
                    <b className="truncate text-[14px] font-bold">{item.name}</b>
                    <span className="truncate text-xs text-muted-foreground">
                      {item.description || (item.isVisible ? membersLabel(count) : "Скрыта от участников")}
                    </span>
                  </span>
                  <span className="font-mono text-[11.5px] font-medium leading-none text-muted-foreground" aria-label={membersLabel(count)}>
                    {count}
                  </span>
                </button>
              );
            })}

        {isNew ? (
          <div className="grid grid-cols-[10px_minmax(0,1fr)] items-center gap-3 rounded-tile border border-hairline bg-active px-3.5 py-3 shadow-tile">
            <i aria-hidden className={cn("h-2.5 w-2.5 rounded-full", dotFor("new"))} />
            <b className="truncate text-[14px] font-bold">{draft?.name.trim() || "Новая роль"}</b>
          </div>
        ) : null}

        {!isLoadingRoles && roles.length === 0 && !isNew ? (
          <p className="py-4 text-[13.5px] text-muted-foreground">В спейсе пока нет ролей.</p>
        ) : null}
      </div>

      {/* Editor */}
      <div className="grid min-w-0 flex-[999_1_360px] content-start gap-3.5">
        {!effective ? (
          isLoadingRoles ? null : (
            <div className="grid justify-items-center gap-2.5 py-12 text-center">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
                <Shield className="h-[22px] w-[22px]" />
              </span>
              <h3 className="text-heading">Ролей пока нет</h3>
              <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
                Роли решают, кто что может делать в спейсе.
              </p>
            </div>
          )
        ) : !draft || (isLoadingRole && !isNew) ? (
          <>
            <Skeleton className="h-7 w-48" />
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-[16px]" />
            ))}
          </>
        ) : (
          <>
            <div className="flex min-h-control items-center gap-2.5">
              <i aria-hidden className={cn("h-3 w-3 shrink-0 rounded-full", dotFor(isNew ? "new" : selectedRoleId ?? "new"))} />
              {isRenaming && editable ? (
                <Input
                  ref={nameInputRef}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && !isNew) {
                      setDraft({ ...draft, name: baseline?.name ?? draft.name });
                      setIsRenaming(false);
                    }
                  }}
                  placeholder="Название роли"
                  aria-label="Название роли"
                  className="h-control flex-1 text-[15px] font-semibold"
                />
              ) : (
                <h3 className="min-w-0 flex-1 truncate text-[18px] font-extrabold tracking-[-0.02em]">{draft.name}</h3>
              )}
              {editable && !isRenaming ? (
                <Button variant="ghost" size="sm" onClick={() => setIsRenaming(true)}>
                  <Pencil className="h-4 w-4" />
                  Переименовать
                </Button>
              ) : null}
            </div>

            {!editable ? (
              <div role="status" className="flex items-center gap-2.5 text-[13.5px] font-medium leading-[1.35] text-muted-foreground">
                <Lock className="h-[18px] w-[18px] shrink-0 text-faint-foreground" />
                Вы можете смотреть роли, но не изменять их.
              </div>
            ) : null}

            <label className="flex cursor-pointer items-center gap-3 rounded-[16px] border border-hairline px-4 py-[11px] text-[14px]">
              <span className="grid flex-1">
                <span className="font-semibold">Видна участникам</span>
                <span className="text-meta text-muted-foreground">Скрытая роль не показывается рядом с именем в списке участников</span>
              </span>
              <Checkbox
                checked={draft.isVisible}
                disabled={!editable}
                onCheckedChange={(value) => setDraft({ ...draft, isVisible: value === true })}
              />
            </label>

            {/* Wide sheets: permission groups flow into columns of at least 360px */}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(360px,100%),1fr))] items-start gap-3.5">
            {groupedActions.map(([group, actions]) => (
              <div key={group} className="grid overflow-hidden rounded-[16px] border border-hairline">
                <b className="px-4 pb-1.5 pt-3 text-[13px] font-bold text-muted-foreground">{group}</b>
                {actions.map((action) => (
                  <label
                    key={action.id}
                    className={cn(
                      "flex items-center gap-3 border-t border-hairline px-4 py-[11px] text-[14px]",
                      editable && "cursor-pointer hover:bg-hover"
                    )}
                  >
                    <span className="flex-1 font-semibold">{action.name}</span>
                    <Checkbox checked={draft.actions.has(action.id)} disabled={!editable} onCheckedChange={() => toggleAction(action.id)} />
                  </label>
                ))}
              </div>
            ))}
            </div>

            {editable && (isDirty || isNew) ? (
              <div className="surface-frost sticky bottom-4 z-[2] mt-1 flex items-center gap-2 rounded-capsule py-1.5 pl-5 pr-1.5 shadow-float">
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-muted-foreground">
                  {isNew ? "Новая роль" : "Есть несохранённые изменения"}
                </span>
                <Button variant="secondary" size="sm" className="rounded-capsule" onClick={handleDiscard} disabled={isSaving}>
                  Отменить
                </Button>
                <Button size="sm" className="rounded-capsule" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {isNew ? "Создать роль" : "Сохранить"}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PersonAvatar } from "@/components/PersonAvatar";
import { useAddUserToSpace } from "@/hooks/useSpaces";
import { USER_SEARCH_MIN_LENGTH, useSearchUsers } from "@/hooks/useUsers";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { toast } from "@/hooks/use-toast";
import type { UserDtoResponseV2 } from "@/types/api";

const SUGGESTIONS = 5;
const nameOf = (user: UserDtoResponseV2) => user.displayName || user.username;

/**
 * «Имя пользователя» + «Добавить в спейс». The button adds the person whose username matches
 * exactly; while typing, up to five matches show underneath with their own «Добавить».
 */
export function AddMemberField({ spaceId, memberUserIds }: { spaceId: number; memberUserIds: ReadonlySet<string> }) {
  const [query, setQuery] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const term = query.trim().replace(/^@/, "");
  const debounced = useDebouncedValue(term, 300);
  const { data: results, isFetching } = useSearchUsers(debounced);
  const addUser = useAddUserToSpace();
  const [addingId, setAddingId] = useState<string | null>(null);
  // Bridges the gap between a successful add and the refreshed member list
  const [addedIds, setAddedIds] = useState<ReadonlySet<string>>(new Set());

  const isLongEnough = term.length >= USER_SEARCH_MIN_LENGTH;
  const isSettled = isLongEnough && term === debounced && !isFetching;
  const suggestions = useMemo(() => (isLongEnough && results ? results.slice(0, SUGGESTIONS) : []), [isLongEnough, results]);
  const isMember = (user: UserDtoResponseV2) => memberUserIds.has(user.id) || addedIds.has(user.id);

  const add = (user: UserDtoResponseV2) => {
    setAddingId(user.id);
    addUser.mutate(
      { spaceId, userId: user.id },
      {
        onSuccess: () => {
          setAddedIds((prev) => new Set(prev).add(user.id));
          setQuery("");
          setHint(null);
          toast({ title: "Участник добавлен", description: `${nameOf(user)} теперь в спейсе.` });
        },
        onSettled: () => setAddingId(null),
      }
    );
  };

  const handleSubmit = () => {
    if (!isLongEnough) {
      setHint(`Введите имя пользователя — хотя бы ${USER_SEARCH_MIN_LENGTH} символа`);
      return;
    }
    if (!isSettled) return; // results for this exact term are still loading
    const exact = (results ?? []).find((user) => user.username.toLowerCase() === term.toLowerCase());
    if (!exact) {
      setHint(suggestions.length > 0 ? `Пользователя «${term}» нет. Может быть, кто-то из найденных ниже?` : `Пользователя «${term}» нет. Проверьте написание.`);
      return;
    }
    if (isMember(exact)) {
      setHint(`${nameOf(exact)} уже в спейсе`);
      return;
    }
    add(exact);
  };

  return (
    <div className="grid gap-2">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <div className="relative min-w-0 flex-[1_1_240px]">
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHint(null);
            }}
            placeholder="Имя пользователя, например olga"
            aria-label="Имя пользователя"
            aria-describedby={hint ? "add-member-hint" : undefined}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {isLongEnough && !isSettled ? (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-faint-foreground" aria-label="Поиск" />
          ) : null}
        </div>
        <Button type="submit" disabled={!!addingId}>
          {addingId ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Добавить в спейс
        </Button>
      </form>

      {hint ? (
        <p id="add-member-hint" role="status" className="text-meta text-muted-foreground">
          {hint}
        </p>
      ) : null}

      {suggestions.length > 0 ? (
        <ul aria-label="Найденные пользователи" className="grid overflow-hidden rounded-float border border-hairline">
          {suggestions.map((user) => {
            const name = nameOf(user);
            const member = isMember(user);
            return (
              <li key={user.id} className="flex items-center gap-3 border-b border-hairline px-3 py-2 last:border-b-0">
                <PersonAvatar name={name} avatarUrl={user.avatarUrl} seed={user.id} className="h-8 w-8 text-[11px]" />
                <span className="grid min-w-0 flex-1">
                  <b className="truncate text-[14px] font-semibold">{name}</b>
                  {user.displayName ? <span className="truncate text-meta text-muted-foreground">{user.username}</span> : null}
                </span>
                {member ? (
                  <span className="inline-flex items-center gap-1 text-meta font-semibold text-success">
                    <Check className="h-4 w-4" />В спейсе
                  </span>
                ) : (
                  <Button size="sm" variant="secondary" disabled={!!addingId} onClick={() => add(user)} aria-label={`Добавить ${name} в спейс`}>
                    {addingId === user.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Добавить
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

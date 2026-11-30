import { useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Link2Off, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpaceAvatar } from "@/components/spaces/SpaceAvatar";
import JoinSpacePageSkeleton from "@/pages/JoinSpacePageSkeleton";
import { useCreateJoinRequest, useSpacePreview } from "@/hooks/useJoinRequests";
import { useLogout } from "@/hooks/useLogout";
import { useUserStore } from "@/store/userStore";
import { notify } from "@/lib/notifications";
import { clearPendingJoinCode, getPendingJoinCode, setPendingJoinCode } from "@/lib/join";
import { redirectToLogin } from "@/lib/auth";

const statusOf = (error: unknown) => (isAxiosError(error) ? error.response?.status : undefined);

const fade = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.18, ease: "easeOut" },
} as const;

/** Not found, expired or a load error: a calm mark, what happened, one way out */
function InviteProblem({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <>
      <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-destructive-soft text-destructive">
        {title.startsWith("Не удалось") ? <AlertCircle className="h-[22px] w-[22px]" /> : <Link2Off className="h-[22px] w-[22px]" />}
      </span>
      <h1 className="text-title">{title}</h1>
      <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">{text}</p>
      <div className="mt-1.5 w-full">{action}</div>
    </>
  );
}

export default function JoinSpacePage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  // Read the session RootLayout already resolved; a second useUser() observer would refetch
  // the failed iam query on mount and loop for guests
  const user = useUserStore((s) => s.user);
  const isAuthenticated = !!user;
  const logout = useLogout();

  const { data: space, isLoading, error } = useSpacePreview(code);
  const joinMutation = useCreateJoinRequest();

  const alreadyMember = statusOf(joinMutation.error) === 409;
  const requestSentAt = joinMutation.data?.createdAt;

  const sendRequest = () => {
    joinMutation.mutate(code, {
      onError: (err) => {
        const status = statusOf(err);
        if (status === 409) return; // shown inline
        if (status === 404) {
          notify.error.generic("Спейс по этой ссылке не найден.");
        } else if (status === 401) {
          // Session expired: log in again and send the request on the way back
          setPendingJoinCode(code);
          redirectToLogin();
        } else {
          notify.error.generic("Не удалось отправить заявку. Попробуйте ещё раз.");
        }
      },
    });
  };

  // Returning from login after pressing "Отправить заявку" as a guest: send it automatically, once.
  // The stored intent is consumed as soon as an authenticated user lands here, even if the invite is invalid.
  const autoSend = useRef<boolean | null>(null);
  useEffect(() => {
    if (!isAuthenticated || autoSend.current !== null) return;
    autoSend.current = getPendingJoinCode() === code;
    clearPendingJoinCode();
  }, [isAuthenticated, code]);

  useEffect(() => {
    if (!isAuthenticated || !space || !autoSend.current) return;
    autoSend.current = false;
    sendRequest();
    // sendRequest is recreated each render; this effect must only fire once per invite
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, space, code]);

  const handleJoin = () => {
    if (!isAuthenticated) {
      setPendingJoinCode(code);
      redirectToLogin();
      return;
    }
    sendRequest();
  };

  const isNotFound = !!error && (statusOf(error) === 404 || statusOf(error) === 400);

  const renderBody = () => {
    if (isLoading) return <JoinSpacePageSkeleton />;
    if (isNotFound || !space) {
      if (error && !isNotFound) {
        return (
          <InviteProblem
            title="Не удалось загрузить приглашение"
            text="Проверьте подключение и попробуйте ещё раз."
            action={
              <Button variant="secondary" size="lg" className="w-full" onClick={() => window.location.reload()}>
                Обновить
              </Button>
            }
          />
        );
      }
      return (
        <InviteProblem
          title="Приглашение недействительно"
          text="Ссылка устарела или содержит ошибку. Попросите участника спейса прислать новую."
          action={
            <Button asChild variant="secondary" size="lg" className="w-full">
              <Link to={isAuthenticated ? "/spaces" : "/"}>{isAuthenticated ? "К моим спейсам" : "На главную"}</Link>
            </Button>
          }
        />
      );
    }

    return (
      <>
        <SpaceAvatar name={space.name} avatarUrl={space.avatarUrl} className="h-[84px] w-[84px]" fallbackClassName="text-[29px]" />
        <h1 className="break-words text-[26px] font-extrabold leading-[30px] tracking-[-0.03em]">{space.name}</h1>

        <div className="mt-1.5 grid w-full gap-2">
          <AnimatePresence mode="wait" initial={false}>
            {requestSentAt ? (
              <motion.div key="sent" {...fade} className="grid gap-3">
                <p role="status" className="flex items-center justify-center gap-2 text-[13.5px] font-medium text-muted-foreground">
                  <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-success" />
                  Заявка отправлена. Спейс появится в списке, когда её примут.
                </p>
                <Button variant="secondary" size="lg" className="w-full" onClick={() => navigate("/spaces")}>
                  К моим спейсам
                </Button>
              </motion.div>
            ) : alreadyMember ? (
              <motion.div key="member" {...fade} className="grid gap-3">
                <p role="status" className="text-[13.5px] font-medium text-muted-foreground">Вы уже участник этого спейса.</p>
                <Button size="lg" className="w-full" onClick={() => navigate("/spaces")}>
                  Открыть спейсы
                </Button>
              </motion.div>
            ) : (
              <motion.div key="join" {...fade}>
                <Button size="lg" className="w-full" onClick={handleJoin} disabled={joinMutation.isPending}>
                  {joinMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Отправить заявку
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </>
    );
  };

  return (
    // The invite on the wall: one sheet in the middle, who you are signed in as underneath
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: "easeOut" }}
        aria-label="Приглашение в спейс"
        className="surface-sheet grid w-full max-w-[460px] justify-items-center gap-3.5 rounded-sheet px-7 pb-7 pt-8 text-center"
      >
        {renderBody()}
      </motion.section>
      {isAuthenticated ? (
        <p className="text-[13px] text-muted-foreground">
          Вы вошли как {user?.username ?? user?.displayName ?? "вы"} ·{" "}
          <button
            type="button"
            onClick={() => void logout(window.location.pathname)}
            className="font-semibold text-primary-text hover:underline"
          >
            Сменить аккаунт
          </button>
        </p>
      ) : null}
    </main>
  );
}

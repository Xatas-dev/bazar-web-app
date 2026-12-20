import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useGetChatById } from "@/hooks/useChat";
import { BREAKPOINTS, useMediaQuery } from "@/hooks/useMediaQuery";
import { useAppViewportHeight } from "@/hooks/useAppViewportHeight";
import { InstallAppSheet } from "@/components/InstallAppSheet";
import { DesktopSpaceList } from "@/components/shell/DesktopSpaceList";
import { CreateSpaceDialog } from "@/components/spaces/CreateSpaceDialog";
import { PushLoginPrompt } from "@/components/push/PushLoginPrompt";

export const AppLayout = () => {
  useAppViewportHeight();
  const isDesktop = useMediaQuery(BREAKPOINTS.md);
  const location = useLocation();
  const isSpaceDetailRoute = /^\/spaces\/\d+/.test(location.pathname);
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const notificationChatIdParam = searchParams.get("chatId");
  const notificationMessageIdParam = searchParams.get("messageId");
  const notificationChatId = notificationChatIdParam ? Number(notificationChatIdParam) : undefined;
  const { data: notificationChat, error: notificationChatError } = useGetChatById(notificationChatId);

  useEffect(() => {
    if (notificationChatError) {
      console.error("[WebPush] Failed to resolve chat route from notification", notificationChatError);
    }
  }, [notificationChatError]);

  useEffect(() => {
    if (!notificationChat || !notificationChatIdParam) {
      return;
    }

    const targetSearchParams = new URLSearchParams();
    targetSearchParams.set("chatId", notificationChatIdParam);
    if (notificationMessageIdParam) {
      targetSearchParams.set("messageId", notificationMessageIdParam);
    }
    targetSearchParams.set("tab", "chat");

    const targetPath = `/spaces/${notificationChat.spaceId}`;
    const targetUrl = `${targetPath}?${targetSearchParams.toString()}`;

    if (`${location.pathname}${location.search}` !== targetUrl) {
      navigate(targetUrl, { replace: true });
    }
  }, [location.pathname, location.search, navigate, notificationChat, notificationChatIdParam, notificationMessageIdParam]);

  return (
    // Height follows the visual viewport so the on-screen keyboard never covers the chat composer.
    // Desktop: the space list sits straight on the wall; the open page floats beside it as a sheet
    // (a space page brings its own sheet and module rail).
    <div className="flex h-[var(--app-height,100dvh)] overflow-clip bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:pt-[env(safe-area-inset-top)]">
      {isDesktop ? <DesktopSpaceList /> : null}

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-clip">
        {/* Phones: every page brings its own floating controls, full-bleed */}
        {isDesktop && !isSpaceDetailRoute ? (
          <main className="surface-sheet relative my-3 mr-3 min-h-0 flex-1 overflow-hidden rounded-sheet">
            <Outlet />
          </main>
        ) : (
          <main className="min-h-0 flex-1 overflow-clip bg-transparent">
            {/* Instant swap: an exit animation here stacked old + new pages for a frame (jump/blink) */}
            <div className="h-full">
              <Outlet />
            </div>
          </main>
        )}
      </div>

      <InstallAppSheet />
      <CreateSpaceDialog />
      <PushLoginPrompt />
    </div>
  );
};

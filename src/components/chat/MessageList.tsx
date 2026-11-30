import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Loader2 } from "lucide-react";
import { useGetChatMessages, useDeleteMessages } from "@/hooks/useChatMessages";
import { useGetChatReactions, useChangeMessageReaction } from "@/hooks/useChatReactions";
import { useUser } from "@/hooks/useUser";
import { useChatWebSocket } from "@/hooks/useChatWebSocket.ts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDayLabel, getDayKey } from "@/lib/chat-dates";
import { ChatReactionResponse, MessageResponse } from "@/types/chat";
import { MessageItem } from "./MessageItem";
import { MessageListSkeleton } from "./MessageListSkeleton";

interface MessageListProps {
  spaceId: number;
  chatId: number;
  onReply?: (message: MessageResponse) => void;
  onEdit?: (message: MessageResponse) => void;
  /** Reply/edit banner is showing, so the floating composer is taller */
  hasComposerBanner?: boolean;
  /** Bumped when the user sends a message: jump to the bottom and follow new messages again */
  scrollToBottomKey?: number;
}

/** Distance from the bottom (px) that still counts as "at the latest message" */
const AT_BOTTOM_THRESHOLD = 48;
/** Distance from the bottom (px) after which the "scroll down" button appears */
const JUMP_BUTTON_THRESHOLD = 320;
/** Start loading older pages this far (px) before the user actually reaches the top */
const PRELOAD_MARGIN = "2000px 0px 0px 0px";
/** No scroll events for this long (ms) and no finger on the screen = the list is at rest */
const SCROLL_IDLE_MS = 150;

const EMPTY_REACTIONS: ChatReactionResponse[] = [];

interface DayGroup {
  key: string;
  label: string;
  items: { message: MessageResponse; showAvatar: boolean; showAuthorName: boolean }[];
}

/**
 * Chat history.
 * The scroller is `flex-col-reverse`, so its scroll origin is the bottom: it opens at the latest
 * message, stays pinned there when messages arrive or the keyboard resizes it, and prepending
 * older pages never moves what is on screen.
 * Mobile browsers (iOS Safari in particular) mishandle content inserted above the viewport, or a
 * scrollTop correction, while a finger or momentum is moving the list: the view jumps. So older
 * pages are fetched in the background but only rendered once the list is at rest.
 */
export const MessageList = ({
  spaceId,
  chatId,
  onReply,
  onEdit,
  hasComposerBanner = false,
  scrollToBottomKey = 0,
}: MessageListProps) => {
  useChatWebSocket(chatId);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError } = useGetChatMessages(
    spaceId,
    chatId
  );
  const { data: availableReactions = EMPTY_REACTIONS } = useGetChatReactions(spaceId, chatId);
  const { user: currentUser } = useUser();
  const currentUserId = currentUser?.id;
  const { mutate: deleteMessages } = useDeleteMessages();
  const { mutate: changeReaction } = useChangeMessageReaction();

  const scrollRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const [showJumpButton, setShowJumpButton] = useState(false);
  /** Newest message id seen before the user scrolled away from the bottom; null while at the bottom */
  const [seenUpToId, setSeenUpToId] = useState<number | null>(null);

  const reactionLabelById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of availableReactions) map[r.reactionId] = r.value;
    return map;
  }, [availableReactions]);

  const touchActiveRef = useRef(false);
  const lastScrollAtRef = useRef(0);

  // Pages (newest first) actually rendered; older fetched pages wait here until scrolling stops
  const pageCount = data?.pages.length ?? 0;
  const [shownPages, setShownPages] = useState(0);
  const visiblePages = shownPages === 0 ? pageCount : Math.min(shownPages, pageCount);
  const hasPendingPages = visiblePages < pageCount;

  useEffect(() => {
    if (pageCount === 0 || pageCount === shownPages) return;
    // First load or a cache reset: show immediately
    if (shownPages === 0 || pageCount < shownPages) {
      setShownPages(pageCount);
      return;
    }
    let timer: number | undefined;
    const showWhenIdle = () => {
      const idle = !touchActiveRef.current && performance.now() - lastScrollAtRef.current > SCROLL_IDLE_MS;
      if (idle) setShownPages(pageCount);
      else timer = window.setTimeout(showWhenIdle, 80);
    };
    showWhenIdle();
    return () => window.clearTimeout(timer);
  }, [pageCount, shownPages]);

  // Pages come newest-first; the list renders oldest → newest
  const messages = useMemo(() => {
    const all = (data?.pages ?? []).slice(0, visiblePages).flatMap((page) => page.content ?? []);
    return all.reverse();
  }, [data, visiblePages]);

  const newestId = messages.length > 0 ? messages[messages.length - 1].id : 0;
  const oldestId = messages.length > 0 ? messages[0].id : 0;

  const dayGroups = useMemo(() => {
    const now = new Date();
    const groups: DayGroup[] = [];
    for (const message of messages) {
      const date = new Date(message.createdAt);
      const key = getDayKey(date);
      let group = groups[groups.length - 1];
      if (!group || group.key !== key) {
        group = { key, label: formatDayLabel(date, now), items: [] };
        groups.push(group);
      }
      group.items.push({ message, showAvatar: true, showAuthorName: true });
    }
    // Consecutive messages of one author within a day form a block: name on the first, avatar on the last
    for (const group of groups) {
      group.items.forEach((item, index) => {
        const prev = group.items[index - 1];
        const next = group.items[index + 1];
        const authorId = item.message.author.userId;
        item.showAuthorName = !prev || prev.message.author.userId !== authorId;
        item.showAvatar = !next || next.message.author.userId !== authorId;
      });
    }
    return groups;
  }, [messages]);

  // Messages present when the chat first renders (and older pages loaded later) appear instantly;
  // only messages newer than that fade in, instead of the whole history blinking on every mount
  const animateAfterIdRef = useRef<number | null>(null);
  if (animateAfterIdRef.current === null && !isLoading && data) {
    animateAfterIdRef.current = newestId;
  }

  const unreadCount =
    seenUpToId === null
      ? 0
      : messages.filter((m) => m.id > seenUpToId && m.author.userId !== currentUserId).length;

  /** Scroll position as of the last scroll event / commit, i.e. what the user is looking at */
  const scrollMetricsRef = useRef({ distanceFromBottom: 0, scrollHeight: 0 });
  const recordScrollMetrics = (container: HTMLDivElement) => {
    scrollMetricsRef.current = {
      distanceFromBottom: Math.abs(container.scrollTop),
      scrollHeight: container.scrollHeight,
    };
  };

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    lastScrollAtRef.current = performance.now();
    recordScrollMetrics(container);
    // Reverse scroller: 0 at the bottom, negative going up
    const distanceFromBottom = Math.abs(container.scrollTop);
    const atBottom = distanceFromBottom < AT_BOTTOM_THRESHOLD;
    setShowJumpButton(distanceFromBottom > JUMP_BUTTON_THRESHOLD);
    setSeenUpToId((current) => (atBottom ? null : current ?? newestId));
  };

  const scrollToBottom = (behavior: ScrollBehavior) => {
    scrollRef.current?.scrollTo({ top: 0, behavior });
  };

  // Sending or starting a reply brings the user down to the latest messages
  useLayoutEffect(() => {
    if (!scrollToBottomKey) return;
    const container = scrollRef.current;
    if (container) container.scrollTop = 0;
    setShowJumpButton(false);
    setSeenUpToId(null);
  }, [scrollToBottomKey]);

  // Browser scroll anchoring is off for this list (it anchored to a whole day section and jumped into
  // the freshly loaded batch), so the position is kept here instead:
  // - older page prepended: the distance from the bottom is unchanged, so the same messages stay on screen
  // - new message while reading history: shift by its height so the view doesn't creep
  // - new message while at the bottom: stay at the bottom
  const edgesRef = useRef({ oldestId, newestId });
  useLayoutEffect(() => {
    const prev = edgesRef.current;
    edgesRef.current = { oldestId, newestId };
    const container = scrollRef.current;
    if (!container) return;
    const { distanceFromBottom, scrollHeight } = scrollMetricsRef.current;

    let target: number | null = null;
    if (newestId > prev.newestId) {
      if (distanceFromBottom < AT_BOTTOM_THRESHOLD) target = 0;
      // A write under a moving finger makes the view jump; a small creep is the lesser evil
      else if (!touchActiveRef.current) target = distanceFromBottom + (container.scrollHeight - scrollHeight);
    } else if (oldestId !== prev.oldestId) {
      // Prepends only render at rest, so this write (if the engine needs one at all) is safe
      target = distanceFromBottom;
    }
    // Reverse scroller: going up means negative scrollTop. Only write when needed
    if (target !== null && Math.abs(Math.abs(container.scrollTop) - target) > 1) {
      container.scrollTop = -target;
    }
  }, [oldestId, newestId]);

  // Infinite history: fetch the next page well before the top is reached
  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = topSentinelRef.current;
    // A fetched page still waiting to be shown counts as "loading": don't queue more behind it
    if (!root || !sentinel || !hasNextPage || isFetchingNextPage || hasPendingPages) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchNextPage();
      },
      { root, rootMargin: PRELOAD_MARGIN }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, hasPendingPages, fetchNextPage, isLoading]);

  // Last layout effect: remember the committed position for the next adjustment
  useLayoutEffect(() => {
    if (scrollRef.current) recordScrollMetrics(scrollRef.current);
  });

  const handleDelete = useCallback(
    (messageId: number) => deleteMessages({ spaceId, chatId, data: { messageIds: [messageId] } }),
    [deleteMessages, spaceId, chatId]
  );

  const handleReact = useCallback(
    (messageId: number, reactionId: string) => changeReaction({ spaceId, chatId, messageId, reactionId }),
    [changeReaction, spaceId, chatId]
  );

  if (isLoading) {
    return <MessageListSkeleton />;
  }

  if (isError) {
    return <div className="p-4 text-center text-destructive">Не удалось загрузить сообщения</div>;
  }

  if (messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 pb-[calc(var(--tray-h,80px)+12px)] pt-[var(--phone-top,0px)] text-center md:pb-24 md:pt-sheet-header">
        <div className="grid justify-items-center gap-1">
          <p className="text-heading">Пока нет сообщений</p>
          <p className="text-[13.5px] font-medium text-muted-foreground">Напишите первое — его увидят все участники спейса.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onTouchStart={() => {
          touchActiveRef.current = true;
        }}
        onTouchEnd={() => {
          touchActiveRef.current = false;
          lastScrollAtRef.current = performance.now();
        }}
        onTouchCancel={() => {
          touchActiveRef.current = false;
        }}
        // Desktop: the thread fills the sheet and scrolls under its frosted header and the composer
        className="message-fade-mask max-md:phone-top-fade relative z-0 flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain [overflow-anchor:none]"
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-4xl flex-col px-2.5 pb-[calc(var(--tray-h,80px)+12px)] pt-[var(--phone-top,56px)] sm:px-6 md:max-w-[var(--thread-width)] md:px-7 md:pt-[calc(var(--sheet-header)+16px)]",
            // Phones: room for the tray (its measured height, banner included). Desktop: the floating
            // composer, taller while a reply/edit banner shows
            hasComposerBanner ? "md:pb-[150px]" : "md:pb-[92px]"
          )}
        >
          <div ref={topSentinelRef} aria-hidden />
          <div className="flex h-10 items-center justify-center text-muted-foreground" aria-live="polite">
            {isFetchingNextPage || hasPendingPages ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-label="Загрузка старых сообщений" />
            ) : !hasNextPage ? (
              <span className="text-meta text-faint-foreground">Начало переписки</span>
            ) : null}
          </div>

          {dayGroups.map((group) => (
            <section key={group.key} className="flex flex-col gap-0.5 pb-2" aria-label={group.label}>
              {/* Day separator. Phones: sticky under the floating header, so it needs a solid ground */}
              <div
                role="separator"
                className="pointer-events-none mb-3 mt-2 self-center rounded-capsule bg-well px-3 py-[5px] text-[11.5px] font-semibold leading-none text-muted-foreground max-md:sticky max-md:top-[calc(var(--phone-top,56px)-4px)] max-md:z-10 max-md:border max-md:border-hairline max-md:bg-surface"
              >
                {group.label}
              </div>
              {group.items.map(({ message, showAvatar, showAuthorName }) => (
                <MessageItem
                  key={message.id}
                  spaceId={spaceId}
                  chatId={chatId}
                  message={message}
                  isCurrentUser={message.author.userId === currentUserId}
                  showAvatar={showAvatar}
                  showAuthorName={showAuthorName}
                  animateIn={animateAfterIdRef.current !== null && message.id > animateAfterIdRef.current}
                  availableReactions={availableReactions}
                  reactionLabelById={reactionLabelById}
                  onDelete={handleDelete}
                  onReply={onReply}
                  onEdit={onEdit}
                  onReact={handleReact}
                />
              ))}
            </section>
          ))}
        </div>
      </div>

      {/* "Scroll down" button above the composer, aligned to the message column */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 z-30",
          "bottom-[calc(var(--tray-h,80px)+12px)]",
          hasComposerBanner ? "md:bottom-[146px]" : "md:bottom-[88px]"
        )}
      >
        <div className="mx-auto flex w-full max-w-4xl justify-end px-3 sm:px-6 md:max-w-[var(--thread-width)] md:px-7">
          <AnimatePresence>
            {showJumpButton || unreadCount > 0 ? (
              <motion.div
                key="jump"
                initial={{ opacity: 0, scale: 0.8, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 8 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="pointer-events-auto relative"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => scrollToBottom("smooth")}
                  aria-label={unreadCount > 0 ? `К новым сообщениям: ${unreadCount}` : "Прокрутить вниз"}
                  className="surface-frost h-control-touch w-control-touch rounded-capsule text-foreground shadow-float hover:bg-frost-strong"
                >
                  <ChevronDown className="h-5 w-5" />
                </Button>
                {unreadCount > 0 ? (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -right-[3px] -top-[3px] grid h-[17px] min-w-[17px] place-items-center rounded-capsule bg-signal px-1 font-mono text-[9.5px] font-semibold leading-none tabular-nums text-signal-foreground"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

import { PersonAvatar } from "@/components/PersonAvatar";
import { cn } from "@/lib/utils";
import { authorTextClass, spiceFor } from "@/lib/spice";
import { formatMessageTime } from "@/lib/chat-dates";
import { MessageResponse, ChatReactionResponse } from "@/types/chat";
import { motion } from "framer-motion";
import { MessageContextMenu } from "./MessageContextMenu";
import { MessageReactions } from "./MessageReactions";
import { MessageText } from "./MessageText";
import { Reply } from "lucide-react";
import { memo, useState } from "react";
import { COARSE_POINTER, useMediaQuery } from "@/hooks/useMediaQuery";

/** Swipe distance (px, leftwards) that triggers "reply" on touch devices */
const SWIPE_REPLY_THRESHOLD = 56;

interface MessageItemProps {
  spaceId: number;
  chatId: number;
  message: MessageResponse;
  isCurrentUser: boolean;
  showAvatar?: boolean;
  showAuthorName?: boolean;
  /** Fade in on mount — only for messages that arrive while the chat is open */
  animateIn?: boolean;
  availableReactions?: ChatReactionResponse[];
  reactionLabelById: Record<string, string>;
  onDelete?: (messageId: number) => void;
  onReply?: (message: MessageResponse) => void;
  onEdit?: (message: MessageResponse) => void;
  onReact?: (messageId: number, reactionId: string) => void;
}

/** Memoized: the list re-renders on scroll state and new messages, unchanged bubbles must not */
export const MessageItem = memo(function MessageItem({
  spaceId,
  chatId,
  message,
  isCurrentUser,
  showAvatar = true,
  showAuthorName = false,
  animateIn = false,
  availableReactions = [],
  reactionLabelById,
  onDelete,
  onReply,
  onEdit,
  onReact,
}: MessageItemProps) {
  const isTouch = useMediaQuery(COARSE_POINTER);
  const [swipeReady, setSwipeReady] = useState(false);

  const formattedTime = formatMessageTime(new Date(message.createdAt));

  const handleDelete = (messageId: number) => {
    if (onDelete) {
      onDelete(messageId);
    }
  };

  const handleReply = () => {
    if (onReply) {
      onReply(message);
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(message);
    }
  };

  const handleReact = (messageId: number, reactionId: string) => {
    if (onReact) {
      onReact(messageId, reactionId);
    }
  };

  const authorDisplayName = message.author?.displayName || "Неизвестный пользователь";
  const replyAuthorDisplayName = message.reply?.author?.displayName || "Неизвестный пользователь";
  const spice = spiceFor(message.author?.userId ?? authorDisplayName);
  // First message of an author's block: a gap above it and the name; last one: avatar and the tail corner
  const isGrouped = !showAuthorName;
  const hasTail = showAvatar;

  const time = (
    <span
      className={cn(
        "float-right ml-3 mt-[7px] select-none font-mono text-[10.5px] font-medium leading-none",
        isCurrentUser ? "text-self-block-muted" : "text-faint-foreground"
      )}
    >
      {message.isEdited ? <em className="mr-1 font-sans not-italic">изм.</em> : null}
      {formattedTime}
    </span>
  );

  return (
    <div className={cn("relative", !isGrouped && "mt-2.5 first:mt-0")}>
    {isTouch ? (
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-well text-muted-foreground transition-all duration-150",
          swipeReady ? "scale-100 opacity-100" : "scale-50 opacity-0"
        )}
      >
        <Reply className="h-4 w-4" />
      </div>
    ) : null}
    <motion.div
      initial={animateIn ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "tween", duration: 0.18, ease: "easeOut" }}
      // Touch: swipe the message left to reply (vertical scrolling stays native)
      drag={isTouch ? "x" : false}
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.45, right: 0 }}
      dragSnapToOrigin
      onDrag={(_, info) => setSwipeReady(info.offset.x <= -SWIPE_REPLY_THRESHOLD)}
      onDragEnd={(_, info) => {
        setSwipeReady(false);
        if (info.offset.x <= -SWIPE_REPLY_THRESHOLD) {
          navigator.vibrate?.(10);
          handleReply();
        }
      }}
      className={cn(
        "relative flex w-full items-end gap-2.5",
        isCurrentUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {!isCurrentUser && (
        <div className="w-8 flex-shrink-0">
          {showAvatar ? (
            <PersonAvatar
              name={authorDisplayName}
              avatarUrl={message.author?.avatarUrl}
              seed={message.author?.userId}
              className="h-8 w-8 text-[11px]"
            />
          ) : null}
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-[78%] flex-col gap-1 sm:max-w-[min(72%,620px)]",
          isCurrentUser ? "items-end" : "items-start"
        )}
      >
        <MessageContextMenu
          spaceId={spaceId}
          chatId={chatId}
          message={message}
          availableReactions={availableReactions}
          reactionLabelById={reactionLabelById}
          onDelete={handleDelete}
          onReply={handleReply}
          onEdit={handleEdit}
          onReact={handleReact}
          isOwn={isCurrentUser}
        >
          <div
            className={cn(
              "w-fit max-w-full rounded-bubble border px-3 pb-[7px] pt-2 text-body",
              // Touch: long-press opens the menu, so suppress the native text-selection callout
              isTouch ? "select-none [-webkit-touch-callout:none]" : "cursor-text select-text",
              isCurrentUser
                ? "border-transparent bg-self-block text-self-block-foreground"
                : "border-hairline bg-bubble text-foreground",
              hasTail && (isCurrentUser ? "rounded-br-tail" : "rounded-bl-tail")
            )}
          >
            {!isCurrentUser && showAuthorName ? (
              <span className={cn("spice-author mb-px block text-meta font-bold", authorTextClass[spice])}>
                {authorDisplayName}
              </span>
            ) : null}
            {message.reply && (
              // Reply quote: a soft well pulled slightly past the text edges, no side stripe
              <div
                className={cn(
                  "-mx-1 mb-1.5 mt-0.5 grid rounded-[12px] px-2.5 py-1.5 text-meta",
                  isCurrentUser ? "bg-self-block-quote" : "bg-primary-soft"
                )}
              >
                <b className={cn("font-[650]", isCurrentUser ? "text-self-block-foreground" : "text-primary-text")}>
                  {replyAuthorDisplayName}
                </b>
                <span className={cn("truncate", isCurrentUser ? "text-self-block-muted" : "text-muted-foreground")}>
                  {message.reply.contentPreview}
                </span>
              </div>
            )}

            <MessageText content={message.content} isOwn={isCurrentUser} trailing={time} />
          </div>
        </MessageContextMenu>

        <MessageReactions
          message={message}
          reactionLabelById={reactionLabelById}
          onReact={handleReact}
        />
      </div>
    </motion.div>
    </div>
  );
});

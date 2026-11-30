import { cn } from "@/lib/utils";
import { MessageResponse } from "@/types/chat";
import { motion } from "framer-motion";

interface MessageReactionsProps {
  message: MessageResponse;
  reactionLabelById: Record<string, string>;
  onReact: (messageId: number, reactionId: string) => void;
}

const getReactionLabel = (reactionId: string, reactionLabelById: Record<string, string>) => {
  return reactionLabelById[reactionId] ?? reactionId;
};

export const MessageReactions = ({ message, reactionLabelById, onReact }: MessageReactionsProps) => {
  const reactions = (message.reactions ?? []).filter((reaction) => reaction.count > 0 || reaction.reactedByMe);

  if (reactions.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {reactions.map((reaction) => {
        const label = getReactionLabel(reaction.reactionId, reactionLabelById);

        return (
          <motion.button
            key={reaction.reactionId}
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{
              scale: reaction.reactedByMe ? 0.82 : 1.3,
              transition: { type: "spring", stiffness: 400, damping: 12 },
            }}
            onClick={() => onReact(message.id, reaction.reactionId)}
            className={cn(
              "inline-flex h-6 items-center gap-[5px] rounded-capsule border px-2 font-mono text-[11.5px] font-medium leading-none transition-colors duration-fast",
              reaction.reactedByMe
                ? "border-primary-text/30 bg-primary-soft text-primary-text"
                : "border-hairline bg-surface text-muted-foreground hover:bg-active"
            )}
            aria-pressed={reaction.reactedByMe}
            title="Нажмите, чтобы поставить или убрать реакцию"
          >
            <span className="font-sans text-[13px] leading-none">{label}</span>
            <span className="tabular-nums">{reaction.count}</span>
          </motion.button>
        );
      })}
    </div>
  );
};

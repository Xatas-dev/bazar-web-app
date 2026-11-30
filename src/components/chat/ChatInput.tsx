import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, Lock, Pencil, Reply, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthorStatus, MessageResponse } from "@/types/chat";
import { cn } from "@/lib/utils";
import { COARSE_POINTER, useMediaQuery } from "@/hooks/useMediaQuery";

interface ChatInputProps {
    onSendMessage: (content: string, replyMessageId?: number) => void;
    onEditMessage?: (messageId: number, newContent: string) => void;
    isLoading: boolean;
    replyToMessage?: MessageResponse | null;
    editingMessage?: MessageResponse | null;
    onCancelReply?: () => void;
    onCancelEdit?: () => void;
    readOnly?: boolean;
    /** «Сообщение в «Дизайн-продукт»» */
    placeholder?: string;
    className?: string;
    /** `float`: a frosted capsule over the chat (desktop). `tray`: a well capsule inside the phone tray */
    variant?: "float" | "tray";
}

/** One line of text in the capsule: 38px = the send button, so the capsule stays 52px tall */
const SINGLE_LINE_HEIGHT = 38;

/** Without the right to write, the composer becomes a calm note in the same place */
function ReadOnlyNote({ inTray }: { inTray: boolean }) {
    return (
        <div
            role="status"
            className={cn(
                "flex items-center justify-center gap-2.5 rounded-capsule px-5 text-center text-[13.5px] font-medium leading-[1.35] text-muted-foreground",
                inTray ? "min-h-[46px] border border-hairline bg-well" : "surface-frost min-h-[52px] shadow-float"
            )}
        >
            <Lock className="h-[18px] w-[18px] shrink-0 text-faint-foreground" />
            <span>Вы можете только читать этот чат</span>
        </div>
    );
}

/**
 * The composer: a frosted capsule floating over the bottom of the chat. A reply or edit shows as a
 * strip above it. Send appears once there is text.
 */
export const ChatInput = ({
    onSendMessage,
    onEditMessage,
    isLoading,
    replyToMessage,
    editingMessage,
    onCancelReply,
    onCancelEdit,
    readOnly = false,
    placeholder = "Сообщение",
    className,
    variant = "float",
}: ChatInputProps) => {
    const inTray = variant === "tray";
    const [content, setContent] = useState("");
    const [isMultiline, setIsMultiline] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    // Phone keyboards have no Shift+Enter: Enter adds a new line, the button sends
    const isTouch = useMediaQuery(COARSE_POINTER);

    // Jump into the field when a reply/edit starts (e.g. after swipe-to-reply)
    useEffect(() => {
        if ((replyToMessage || editingMessage) && !readOnly) {
            textareaRef.current?.focus();
        }
    }, [replyToMessage, editingMessage, readOnly]);

    // Update content when switching between edit and reply
    useEffect(() => {
        if (editingMessage) {
            setContent(editingMessage.content);
        } else if (replyToMessage) {
            setContent("");
        }
    }, [editingMessage, replyToMessage]);

    // Auto-resize; past one line the capsule relaxes to sheet corners so the text isn't clipped
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.style.height = "auto";
        textarea.style.height = textarea.scrollHeight + "px";
        setIsMultiline(textarea.scrollHeight > SINGLE_LINE_HEIGHT + 1);
    }, [content]);

    const canSend = !!content.trim() && !isLoading && !readOnly;

    const handleSend = () => {
        if (!canSend) return;
        if (editingMessage && onEditMessage) {
            onEditMessage(editingMessage.id, content);
        } else {
            onSendMessage(content, replyToMessage?.id);
        }
        setContent("");
        if (editingMessage && onCancelEdit) {
            onCancelEdit();
        } else if (onCancelReply) {
            onCancelReply();
        }
    };

    const getAuthorDisplayName = (message: MessageResponse) => {
        if (message.author.status === AuthorStatus.UNKNOWN) {
            return "Неизвестный пользователь";
        }
        return message.author.displayName || "Неизвестный пользователь";
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (readOnly || isTouch || e.nativeEvent.isComposing) {
            return;
        }
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (readOnly) {
        return (
            <div className={className}>
                <ReadOnlyNote inTray={inTray} />
            </div>
        );
    }

    const banner = editingMessage
        ? { icon: Pencil, title: "Редактирование", text: editingMessage.content, cancelLabel: "Отменить редактирование", onCancel: () => { setContent(""); onCancelEdit?.(); } }
        : replyToMessage
            ? { icon: Reply, title: getAuthorDisplayName(replyToMessage), text: replyToMessage.content, cancelLabel: "Отменить ответ", onCancel: () => onCancelReply?.() }
            : null;

    return (
        <div className={cn("grid gap-1.5", className)}>
            {banner ? (
                // Frost underneath: the strip floats over messages, and primary-soft alone is see-through
                // (in the tray the tray itself is the frost)
                <div className={cn("overflow-hidden rounded-float animate-in fade-in-0 slide-in-from-bottom-1 duration-150", !inTray && "surface-frost shadow-float")}>
                    <div className="flex items-center gap-2 bg-primary-soft py-1.5 pl-3 pr-1.5 text-meta shadow-[inset_2px_0_0_hsl(var(--primary-text))]">
                        <banner.icon className="h-4 w-4 shrink-0 text-primary-text" />
                        <div className="grid min-w-0 flex-1">
                            <b className="truncate font-semibold text-primary-text">{banner.title}</b>
                            <span className="truncate text-muted-foreground">{banner.text}</span>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 rounded-capsule"
                            onClick={banner.onCancel}
                            aria-label={banner.cancelLabel}
                            title={banner.cancelLabel}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            ) : null}

            <div
                className={cn(
                    "flex items-end gap-0.5 transition-[border-color] duration-fast focus-within:border-primary-text",
                    inTray ? "min-h-[46px] border border-hairline bg-well p-1" : "surface-frost min-h-[52px] p-[7px] shadow-float",
                    isMultiline ? (inTray ? "rounded-float" : "rounded-sheet") : "rounded-capsule"
                )}
            >
                <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    aria-label="Сообщение"
                    enterKeyHint={isTouch ? "enter" : "send"}
                    rows={1}
                    className="max-h-32 min-h-[38px] min-w-0 flex-1 resize-none bg-transparent px-3 py-[8.5px] text-body text-foreground outline-none placeholder:text-muted-foreground pointer-coarse:text-base md:max-h-40"
                />
                {content.trim() ? (
                    <button
                        type="button"
                        onClick={handleSend}
                        disabled={!canSend}
                        aria-label={editingMessage ? "Сохранить изменения" : "Отправить"}
                        title={editingMessage ? "Сохранить изменения" : "Отправить"}
                        // Keep the keyboard open: don't move focus away from the textarea on tap
                        onPointerDown={(e) => { if (e.pointerType !== "mouse") e.preventDefault(); }}
                        className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-capsule bg-primary text-primary-foreground shadow-button transition-[background-color,transform] duration-fast hover:bg-primary-hover active:scale-[0.96] disabled:opacity-50"
                    >
                        <ArrowUp className="h-4 w-4" />
                    </button>
                ) : null}
            </div>
        </div>
    );
};

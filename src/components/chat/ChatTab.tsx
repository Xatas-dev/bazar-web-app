import {isAxiosError} from "axios";
import {useCreateChat, useGetChatBySpace} from "@/hooks/useChat";
import {useCreateMessage, useEditMessage} from "@/hooks/useChatMessages";
import {MessageList} from "./MessageList";
import {ChatInput} from "./ChatInput";
import {AlertCircle, MessageSquarePlus} from "lucide-react";
import {Button} from "@/components/ui/button";
import {ChatTabSkeleton} from "./ChatTabSkeleton";
import {useCallback, useState} from "react";
import {createPortal} from "react-dom";
import {MessageResponse} from "@/types/chat";
import { notify } from "@/lib/notifications";

interface ChatTabProps {
    spaceId: number;
    canWrite?: boolean;
    /** Composer placeholder, «Сообщение в «Дизайн-продукт»» */
    placeholder?: string;
    /** Phones: the tray element the composer renders into (instead of floating over the list) */
    composerTarget?: HTMLElement | null;
}

export function ChatTab({spaceId, canWrite = true, placeholder, composerTarget}: ChatTabProps) {
    const {data: chat, isLoading: isLoadingChat, isError, error} = useGetChatBySpace(spaceId);
    const createChatMutation = useCreateChat();
    const createMessageMutation = useCreateMessage();
    const editMessageMutation = useEditMessage();
    const [replyToMessage, setReplyToMessage] = useState<MessageResponse | null>(null);
    const [editingMessage, setEditingMessage] = useState<MessageResponse | null>(null);
    const [scrollToBottomKey, setScrollToBottomKey] = useState(0);

    const handleCreateChat = () => {
        if (!canWrite) {
            notify.error.forbidden();
            return;
        }
        createChatMutation.mutate({spaceId});
    };

    const handleSendMessage = (content: string, replyMessageId?: number) => {
        if (chat?.id) {
            createMessageMutation.mutate({spaceId, chatId: chat.id, data: {content, replyMessageId}});
            // Replying from the middle of the history must still show the sent message
            setScrollToBottomKey((key) => key + 1);
        }
    };

    // Stable callbacks: they are passed to every memoized message bubble
    const handleReply = useCallback((message: MessageResponse) => {
        setReplyToMessage(message);
        // Starting a reply takes the user down to the composer and the latest messages
        setScrollToBottomKey((key) => key + 1);
    }, []);

    const handleCancelReply = () => {
        setReplyToMessage(null);
    };

    const handleEditMessage = useCallback((message: MessageResponse) => {
        setEditingMessage(message);
    }, []);

    const handleCancelEdit = () => {
        setEditingMessage(null);
    };

    const handleEditMessageSubmit = (messageId: number, newContent: string) => {
        if (chat?.id) {
            editMessageMutation.mutate(
                {spaceId, chatId: chat.id, messageId, data: {newContent}},
                {
                    onSuccess: () => {
                        setEditingMessage(null);
                    },
                }
            );
        }
    };

    if (isLoadingChat) {
        return <ChatTabSkeleton />;
    }

    if (isError) {
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (status !== 404) {
            return (
                <div className="grid h-full place-items-center p-6">
                    <div className="grid justify-items-center gap-2.5 text-center">
                        <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-destructive-soft text-destructive">
                            <AlertCircle className="h-[22px] w-[22px]"/>
                        </span>
                        <h3 className="text-heading">Не удалось загрузить чат</h3>
                        <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
                            Попробуйте обновить страницу чуть позже.
                        </p>
                    </div>
                </div>
            );
        }
    }

    if (!chat) {
        return (
            <div className="grid h-full min-h-[400px] place-items-center px-6 text-center">
                <div className="grid justify-items-center gap-2.5">
                    <span className="grid h-[52px] w-[52px] place-items-center rounded-[18px] bg-primary-soft text-primary-text">
                        <MessageSquarePlus className="h-[22px] w-[22px]"/>
                    </span>
                    <h3 className="text-heading">В этом спейсе ещё нет чата</h3>
                    <p className="max-w-[34ch] text-[13.5px] font-medium leading-[19px] text-muted-foreground">
                        Создайте его, чтобы участники могли переписываться.
                    </p>
                    {canWrite ? (
                        <Button onClick={handleCreateChat} disabled={createChatMutation.isPending} className="mt-1.5">
                            Создать чат
                        </Button>
                    ) : null}
                </div>
            </div>
        );
    }

    const composerProps = {
        onSendMessage: handleSendMessage,
        onEditMessage: handleEditMessageSubmit,
        isLoading: createMessageMutation.isPending || editMessageMutation.isPending,
        replyToMessage,
        editingMessage,
        onCancelReply: handleCancelReply,
        onCancelEdit: handleCancelEdit,
        readOnly: !canWrite,
        placeholder,
    };

    return (
        <div className="relative flex h-full min-h-0 flex-col bg-transparent">
            <MessageList
                spaceId={spaceId}
                chatId={chat.id}
                onReply={handleReply}
                onEdit={handleEditMessage}
                hasComposerBanner={!!replyToMessage || !!editingMessage}
                scrollToBottomKey={scrollToBottomKey}
            />

            {composerTarget
                ? createPortal(
                    <ChatInput
                        className="w-full"
                        variant="tray"
                        {...composerProps}
                    />,
                    composerTarget
                )
                : (
                    // Composer floats over the list (frosted)
                    <div className="pointer-events-none absolute inset-x-0 bottom-[18px] z-30">
                        <div className="mx-auto w-[min(calc(var(--thread-width)-56px),calc(100%-48px))]">
                            <ChatInput className="pointer-events-auto w-full" {...composerProps} />
                        </div>
                    </div>
                )}
        </div>
    );
}

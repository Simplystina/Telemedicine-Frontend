import { useEffect, useRef } from 'react';
import { useSocket, type ChatBlocked } from '../context/SocketContext';
import type { Message } from '@/types';

export function useMessagingSocket(
    onNewMessage: (msg: Message) => void,
    onSessionChange?: (isOpen: boolean) => void,
    onChatBlocked?: (b: ChatBlocked) => void,
) {
    const { sendMessage, onMessage, onSessionChange: subscribeSession, onChatBlocked: subscribeBlocked } = useSocket();

    const messageRef = useRef(onNewMessage);
    const sessionRef = useRef(onSessionChange);
    const blockedRef = useRef(onChatBlocked);
    messageRef.current = onNewMessage;
    sessionRef.current = onSessionChange;
    blockedRef.current = onChatBlocked;

    useEffect(() => {
        return onMessage((msg) => messageRef.current(msg));
    }, [onMessage]);

    useEffect(() => {
        if (!onSessionChange) return;
        return subscribeSession((isOpen) => sessionRef.current?.(isOpen));
    }, [subscribeSession, onSessionChange]);

    useEffect(() => {
        if (!onChatBlocked) return;
        return subscribeBlocked((b) => blockedRef.current?.(b));
    }, [subscribeBlocked, onChatBlocked]);

    return { sendMessage };
}

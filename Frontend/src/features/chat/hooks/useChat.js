import { initializeSocketConnection } from "../service/chat.socket";
import { sendMessage, getChats, getMessages, deleteChat } from "../service/chat.api";
import { setChats, setCurrentChatId, setError, setLoading, createNewChat, removeChat, updateChatLastUpdated, addNewMessage, addMessages } from "../chat.slice";
import { useDispatch } from "react-redux";
import { useCallback } from "react";


export const useChat = () => {

    const dispatch = useDispatch()


    const handleSendMessage = useCallback(async ({ message, chatId }) => {
        dispatch(setLoading(true))
        dispatch(setError(null))
        const optimisticChatId = chatId ? null : `pending-${Date.now()}`
        if (optimisticChatId) {
            dispatch(createNewChat({
                chatId: optimisticChatId,
                title: message.replace(/\s+/g, " ").slice(0, 40).trim() || "New Chat",
                lastUpdated: new Date().toISOString(),
            }))
            dispatch(setCurrentChatId(optimisticChatId))
        }

        try {
            const data = await sendMessage({ message, chatId })
            const { chat, aiMessage } = data
            if (optimisticChatId) {
                dispatch(removeChat(optimisticChatId))
                dispatch(createNewChat({
                    chatId: chat._id,
                    title: chat.title,
                    lastUpdated: chat.updatedAt,
                }))
            } else {
                dispatch(updateChatLastUpdated({
                    chatId: chat._id,
                    lastUpdated: chat.updatedAt,
                }))
            }
            dispatch(addNewMessage({
                chatId: chat._id,
                content: message,
                role: "user",
            }))
            dispatch(addNewMessage({
                chatId: chat._id,
                content: aiMessage.content,
                role: aiMessage.role,
            }))
            dispatch(setCurrentChatId(chat._id))
            return true
        } catch (error) {
            if (optimisticChatId) {
                dispatch(removeChat(optimisticChatId))
            }
            dispatch(setError(
                error.response?.data?.message
                || error.response?.data?.err
                || error.message
                || "Failed to send message"
            ))
            return false
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    const handleNewChat = useCallback(() => {
        dispatch(setCurrentChatId(null))
        dispatch(setError(null))
    }, [dispatch])

    const handleDeleteChat = useCallback(async (chatId) => {
        dispatch(setError(null))
        try {
            await deleteChat(chatId)
            dispatch(removeChat(chatId))
            return true
        } catch (error) {
            dispatch(setError(
                error.response?.data?.message
                || error.response?.data?.err
                || error.message
                || "Failed to delete chat"
            ))
            return false
        }
    }, [dispatch])

    const handleGetChats = useCallback(async () => {
        dispatch(setLoading(true))
        dispatch(setError(null))
        try {
            const data = await getChats()
            const { chats } = data
            dispatch(setChats(chats.reduce((acc, chat) => {
                acc[ chat._id ] = {
                    id: chat._id,
                    title: chat.title,
                    messages: [],
                    lastUpdated: chat.updatedAt,
                }
                return acc
            }, {})))
            return true
        } catch (error) {
            dispatch(setError(
                error.response?.data?.message
                || error.response?.data?.err
                || error.message
                || "Failed to load chats"
            ))
            return false
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    const handleOpenChat = useCallback(async (chatId, chats) => {
        dispatch(setError(null))
        try {
            if (chats[ chatId ]?.messages.length === 0) {
                const data = await getMessages(chatId)
                const { messages } = data

                const formattedMessages = messages.map(msg => ({
                    content: msg.content,
                    role: msg.role,
                }))

                dispatch(addMessages({
                    chatId,
                    messages: formattedMessages,
                }))
            }
            dispatch(setCurrentChatId(chatId))
            return true
        } catch (error) {
            dispatch(setError(
                error.response?.data?.message
                || error.response?.data?.err
                || error.message
                || "Failed to open chat"
            ))
            return false
        }
    }, [dispatch])

    return {
        initializeSocketConnection,
        handleSendMessage,
        handleNewChat,
        handleDeleteChat,
        handleGetChats,
        handleOpenChat
    }

}
import { createSlice } from "@reduxjs/toolkit";

const chatSlice = createSlice({
    name: "chat",
    initialState: {
        chats: {},
        currentChatId: null,
        loading: false,
        error: null,
    },
    reducers: {
        setChats: (state, action) => {
            state.chats = action.payload;
        },
        setCurrentChatId: (state, action) => {
            state.currentChatId = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        createNewChat: (state, action) => {
            const { chatId, title, lastUpdated = null } = action.payload;
            state.chats[chatId] = {
                id: chatId,
                title,
                messages: [],
                lastUpdated,
            };
        },
        removeChat: (state, action) => {
            delete state.chats[action.payload];
            if (state.currentChatId === action.payload) {
                state.currentChatId = null;
            }
        },
        updateChatLastUpdated: (state, action) => {
            const { chatId, lastUpdated } = action.payload;
            if (state.chats[chatId]) {
                state.chats[chatId].lastUpdated = lastUpdated;
            }
        },
        addNewMessage: (state, action) => {
            const { chatId, content, role } = action.payload;
            const chat = state.chats[chatId];
            if (!chat) {
                return;
            }

            chat.messages.push({
                id: `${chatId}-${chat.messages.length}`,
                content,
                role,
            });
        },
        addMessages: (state, action) => {
            const { chatId, messages } = action.payload;
            const chat = state.chats[chatId];
            if (!chat) {
                return;
            }

            chat.messages = messages.map((message, index) => ({
                ...message,
                id: message.id || `${chatId}-${index}`,
            }));
        },
    },
});

export const {
    setChats,
    setCurrentChatId,
    setError,
    setLoading,
    createNewChat,
    removeChat,
    updateChatLastUpdated,
    addNewMessage,
    addMessages,
} = chatSlice.actions;

export default chatSlice.reducer;

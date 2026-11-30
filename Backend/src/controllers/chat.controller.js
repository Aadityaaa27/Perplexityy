import chatModel from "../models/chat.model.js";
import messageModel from "../models/message.model.js";
import { generateResponse } from "../services/ai.service.js";

export async function sendMessage(req, res) {
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    const chatId = req.body.chat;

    if (!message) {
        return res.status(400).json({
            message: "Message is required",
            success: false,
        });
    }

    let chat;
    if (chatId) {
        chat = await chatModel.findOne({ _id: chatId, user: req.user.id });
        if (!chat) {
            return res.status(404).json({
                message: "Chat not found",
                success: false,
            });
        }
    }

    const previousMessages = chat
        ? await messageModel.find({ chat: chat._id }).sort({ createdAt: 1 }).select("role content -_id")
        : [];
    const conversation = [
        ...previousMessages.map(({ role, content }) => ({ role, content })),
        { role: "user", content: message },
    ];

    let aiContent;
    try {
        aiContent = await generateResponse(conversation);
    } catch (error) {
        const upstreamStatus = error.status || error.statusCode || error.response?.status;
        const errorDetails = `${error.code || ""} ${error.message || ""}`;
        if (upstreamStatus === 429 || /429|quota|rate.?limit|resource_exhausted/i.test(errorDetails)) {
            return res.status(429).json({
                message: "An AI or web-search provider rate limit was reached. Check Gemini and Tavily usage, then retry.",
                success: false,
            });
        }
        if (upstreamStatus === 404) {
            return res.status(502).json({
                message: "The AI provider could not find the configured model. Set GEMINI_MODEL to a supported model such as gemini-3.6-flash, then restart the backend.",
                success: false,
            });
        }
        if (upstreamStatus === 503 || upstreamStatus === 504) {
            return res.status(503).json({
                message: "The AI or web-search provider is temporarily unavailable. An alternate model was tried; please retry shortly.",
                success: false,
            });
        }
        throw error;
    }

    if (!chat) {
        const title = message.replace(/\s+/g, " ").slice(0, 40).trim() || "New Chat";
        chat = await chatModel.create({ user: req.user.id, title });
    }

    const [userMessage, aiMessage] = await messageModel.create([
        { chat: chat._id, content: message, role: "user" },
        { chat: chat._id, content: aiContent, role: "ai" },
    ]);

    chat.updatedAt = new Date();
    await chat.save();

    return res.status(201).json({ chat, userMessage, aiMessage });
}

export async function getChats(req, res) {
    const chats = await chatModel.find({ user: req.user.id }).sort({ updatedAt: -1 });
    return res.status(200).json({ chats });
}

export async function getMessages(req, res) {
    const chat = await chatModel.findOne({ _id: req.params.chatId, user: req.user.id });
    if (!chat) {
        return res.status(404).json({
            message: "Chat not found",
            success: false,
        });
    }

    const messages = await messageModel.find({ chat: chat._id }).sort({ createdAt: 1 });
    return res.status(200).json({ messages });
}

export async function deleteChat(req, res) {
    const chat = await chatModel.findOneAndDelete({
        _id: req.params.chatId,
        user: req.user.id,
    });

    if (!chat) {
        return res.status(404).json({
            message: "Chat not found",
            success: false,
        });
    }

    await messageModel.deleteMany({ chat: chat._id });
    return res.status(200).json({ success: true });
}

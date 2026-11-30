import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage, AIMessage, tool, createAgent } from "langchain";
import * as z from "zod";
import { searchInternet } from "./internet.services.js";

const searchInternetTool = tool(
    searchInternet,
    {
        name: "searchInternet",
        description: "Use this tool to get the latest information from the internet.",
        schema: z.object({
            query: z.string().describe("The search query to look up on the internet.")
        })
    }
)

const geminiModels = new Map();
const agents = new Map();
const fastModel = "gemini-3.5-flash-lite";
const fallbackModel = "gemini-3.6-flash";

function getConfiguredModel() {
    const configuredModel = process.env.GEMINI_MODEL;
    return !configuredModel || configuredModel === "gemini-2.5-flash"
        ? fastModel
        : configuredModel;
}

function getGeminiModel(modelName) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is required to use chat.");
    }

    if (!geminiModels.has(modelName)) {
        geminiModels.set(modelName, new ChatGoogleGenerativeAI({
            model: modelName,
            apiKey: process.env.GEMINI_API_KEY,
        }));
    }

    return geminiModels.get(modelName);
}

function getAgent(modelName) {
    if (!agents.has(modelName)) {
        agents.set(modelName, createAgent({
            model: getGeminiModel(modelName),
            tools: [ searchInternetTool ],
        }));
    }

    return agents.get(modelName);
}

function getErrorStatus(error) {
    return error.status || error.statusCode || error.response?.status;
}

export async function generateResponse(messages) {
    const input = {
        messages: [
            new SystemMessage(`
                You are a helpful and precise assistant for answering questions.
                If you don't know the answer, say you don't know. 
                If the question requires up-to-date information, use the "searchInternet" tool to get the latest information from the internet and then answer based on the search results.
            `),
            ...(messages.map(msg => {
                if (msg.role == "user") {
                    return new HumanMessage(msg.content)
                } else if (msg.role == "ai") {
                    return new AIMessage(msg.content)
                }
            })) ]
    };

    const modelName = getConfiguredModel();
    try {
        const response = await getAgent(modelName).invoke(input);
        return response.messages[response.messages.length - 1].text;
    } catch (error) {
        const status = getErrorStatus(error);
        const alternateModel = modelName === fallbackModel ? fastModel : fallbackModel;
        if (![ 404, 429, 503, 504 ].includes(status)) {
            throw error;
        }

        console.warn(`Gemini model ${modelName} returned ${status}; retrying with ${alternateModel}.`);
        const response = await getAgent(alternateModel).invoke(input);
        return response.messages[response.messages.length - 1].text;
    }

}


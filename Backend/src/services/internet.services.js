import { tavily as Tavily } from "@tavily/core"

const tavily = process.env.TAVILY_API_KEY
    ? Tavily({ apiKey: process.env.TAVILY_API_KEY })
    : null


export const searchInternet = async ({ query }) => {
    if (!tavily) {
        throw new Error("TAVILY_API_KEY is required to search the internet.")
    }

    const results = await tavily.search(query, {
        maxResults: 5,
    })

    return JSON.stringify(results)
}
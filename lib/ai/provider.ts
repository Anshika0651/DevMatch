import { AI_CONFIG } from "@/lib/ai/config"

export interface AIProvider {
  name: string
  available: boolean
  embeddingModel: string | null
  embed(input: string): Promise<number[] | null>
  generate(input: string, instructions: string): Promise<string | null>
}

class DisabledProvider implements AIProvider {
  name = AI_CONFIG.provider
  available = false
  embeddingModel = null
  async embed() { return null }
  async generate() { return null }
}

async function requestJson(url: string, body: Record<string, unknown>, label: string, apiKey: string): Promise<unknown> {
  let lastError: Error | null = null
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20_000),
      })
      if (!response.ok) {
        const error = new Error(`${label} request failed (${response.status}).`)
        if (attempt === 1 || response.status < 500 && response.status !== 429) throw error
        lastError = error
      } else {
        return await response.json()
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(`${label} request failed.`)
      if (attempt === 1) break
    }
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
  }
  const errorName = lastError?.name || "Error"
  const errorMessage = lastError?.message || `${label} request failed.`
  console.error(`${label} failed: ${errorName}: ${errorMessage}`)
  throw new Error(`${label} request failed. Try again later.`)
}

class OpenAIProvider implements AIProvider {
  name = "openai"
  available = true
  embeddingModel = AI_CONFIG.embeddingModel
  private apiKey = process.env.OPENAI_API_KEY!

  async embed(input: string): Promise<number[] | null> {
    if (!input.trim()) return null
    const data = await requestJson("https://api.openai.com/v1/embeddings", {
      model: this.embeddingModel,
      input: input.slice(0, 24_000),
      encoding_format: "float",
    }, "Embedding provider", this.apiKey)
    if (!data || typeof data !== "object" || !("data" in data)) return null
    const vector = (data as { data?: { embedding?: unknown }[] }).data?.[0]?.embedding
    return Array.isArray(vector) && vector.every((value) => typeof value === "number") ? vector : null
  }

  async generate(input: string, instructions: string): Promise<string | null> {
    const data = await requestJson("https://api.openai.com/v1/responses", {
      model: AI_CONFIG.llmModel,
      instructions,
      input: input.slice(0, 12_000),
      max_output_tokens: 500,
    }, "Text generation provider", this.apiKey)
    if (!data || typeof data !== "object" || !("output" in data)) return null
    const output = (data as { output?: { content?: { type?: string; text?: string }[] }[] }).output || []
    const text = output.flatMap((item) => item.content || []).filter((part) => part.type === "output_text").map((part) => part.text || "").join("\n").trim()
    return text || null
  }
}

export function getAIProvider(): AIProvider {
  if (AI_CONFIG.provider === "openai" && process.env.OPENAI_API_KEY) return new OpenAIProvider()
  return new DisabledProvider()
}

export function getHybridWeights() {
  return { rule: AI_CONFIG.ruleWeight, interest: AI_CONFIG.interestWeight }
}
